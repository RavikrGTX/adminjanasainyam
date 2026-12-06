<?php
/**
 * Plugin Name: Janasainyam Tools
 * Description: Reader counts for e-paper editions, the editor details shown on the e-paper home page, and the email subscribers list. Used by the Janasainyam admin portal and e-paper site.
 * Version: 1.1.0
 * Requires at least: 5.6
 * Requires PHP: 7.4
 * Author: Janasainyam
 */

if (!defined('ABSPATH')) {
    exit;
}

const JANASAINYAM_VIEWS_META = '_janasainyam_views';
const JANASAINYAM_SETTINGS_OPTION = 'janasainyam_settings';
const JANASAINYAM_SETTINGS_FIELDS = ['editor_name', 'editor_title', 'editor_photo', 'editor_message'];

/** Responses that must never be served from a page cache (e.g. LiteSpeed on Hostinger). */
function janasainyam_fresh(WP_REST_Response $response): WP_REST_Response
{
    $response->header('Cache-Control', 'no-cache, no-store, must-revalidate');
    $response->header('X-LiteSpeed-Cache-Control', 'no-cache');
    return $response;
}

function janasainyam_is_edition($id): bool
{
    $post = get_post($id);
    return $post && $post->post_type === 'attachment' && $post->post_mime_type === 'application/pdf';
}

function janasainyam_views($id): int
{
    return (int) get_post_meta($id, JANASAINYAM_VIEWS_META, true);
}

// ── Subscribers: one small table, email unique ───────────────────────────────
const JANASAINYAM_DB_VERSION = 1;

function janasainyam_subscribers_table(): string
{
    global $wpdb;
    return $wpdb->prefix . 'janasainyam_subscribers';
}

function janasainyam_install()
{
    global $wpdb;
    require_once ABSPATH . 'wp-admin/includes/upgrade.php';
    $table = janasainyam_subscribers_table();
    dbDelta("CREATE TABLE {$table} (
  id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  email varchar(190) NOT NULL,
  source varchar(40) NOT NULL DEFAULT '',
  created_at datetime NOT NULL,
  PRIMARY KEY  (id),
  UNIQUE KEY email (email)
) {$wpdb->get_charset_collate()};");
    update_option('janasainyam_db_version', JANASAINYAM_DB_VERSION, false);
}

register_activation_hook(__FILE__, 'janasainyam_install');
// Also covers a plugin update uploaded without re-activating.
add_action('plugins_loaded', function () {
    if ((int) get_option('janasainyam_db_version') < JANASAINYAM_DB_VERSION) {
        janasainyam_install();
    }
});

function janasainyam_can_edit(): bool
{
    return current_user_can('edit_posts');
}

add_action('rest_api_init', function () {
    // POST /wp-json/janasainyam/v1/views/123 – one more reader (the site sends at most one per browser per day).
    register_rest_route('janasainyam/v1', '/views/(?P<id>\d+)', [
        'methods' => 'POST',
        'permission_callback' => '__return_true',
        'callback' => function (WP_REST_Request $request) {
            global $wpdb;
            $id = (int) $request['id'];
            if (!janasainyam_is_edition($id)) {
                return new WP_Error('not_found', 'Unknown edition', ['status' => 404]);
            }
            // A single atomic UPDATE, so simultaneous readers are never lost.
            $updated = $wpdb->query($wpdb->prepare(
                "UPDATE {$wpdb->postmeta} SET meta_value = CAST(meta_value AS UNSIGNED) + 1 WHERE post_id = %d AND meta_key = %s",
                $id,
                JANASAINYAM_VIEWS_META
            ));
            if (!$updated) {
                add_post_meta($id, JANASAINYAM_VIEWS_META, 1, true);
            }
            wp_cache_delete($id, 'post_meta');
            return janasainyam_fresh(new WP_REST_Response(['id' => $id, 'views' => janasainyam_views($id)]));
        },
    ]);

    // GET /wp-json/janasainyam/v1/views?ids=1,2,3 – counts for several editions.
    register_rest_route('janasainyam/v1', '/views', [
        'methods' => 'GET',
        'permission_callback' => '__return_true',
        'callback' => function (WP_REST_Request $request) {
            $ids = array_slice(array_filter(array_map('intval', explode(',', (string) $request->get_param('ids')))), 0, 300);
            $out = [];
            foreach ($ids as $id) {
                $out[$id] = janasainyam_views($id);
            }
            return janasainyam_fresh(new WP_REST_Response((object) $out));
        },
    ]);

    // GET (public) / POST (logged-in editors) /wp-json/janasainyam/v1/settings – editor details.
    register_rest_route('janasainyam/v1', '/settings', [
        [
            'methods' => 'GET',
            'permission_callback' => '__return_true',
            'callback' => function () {
                $saved = get_option(JANASAINYAM_SETTINGS_OPTION, []);
                $out = [];
                foreach (JANASAINYAM_SETTINGS_FIELDS as $field) {
                    $out[$field] = isset($saved[$field]) ? (string) $saved[$field] : '';
                }
                return janasainyam_fresh(new WP_REST_Response($out));
            },
        ],
        [
            'methods' => 'POST',
            'permission_callback' => function () {
                return current_user_can('edit_posts');
            },
            'callback' => function (WP_REST_Request $request) {
                $saved = get_option(JANASAINYAM_SETTINGS_OPTION, []);
                foreach (JANASAINYAM_SETTINGS_FIELDS as $field) {
                    $value = $request->get_param($field);
                    if ($value === null) {
                        continue;
                    }
                    if ($field === 'editor_photo') {
                        $saved[$field] = esc_url_raw((string) $value);
                    } elseif ($field === 'editor_message') {
                        $saved[$field] = sanitize_textarea_field((string) $value);
                    } else {
                        $saved[$field] = sanitize_text_field((string) $value);
                    }
                }
                update_option(JANASAINYAM_SETTINGS_OPTION, $saved, false);
                return janasainyam_fresh(new WP_REST_Response($saved));
            },
        ],
    ]);

    // POST /wp-json/janasainyam/v1/subscribe {email, source} – public sign-up form on the site.
    register_rest_route('janasainyam/v1', '/subscribe', [
        'methods' => 'POST',
        'permission_callback' => '__return_true',
        'callback' => function (WP_REST_Request $request) {
            global $wpdb;
            $email = strtolower(trim((string) $request->get_param('email')));
            if (strlen($email) > 190 || !is_email($email)) {
                return new WP_Error('invalid_email', 'Invalid email address', ['status' => 400]);
            }
            $source = substr(sanitize_key((string) $request->get_param('source')), 0, 40);
            $inserted = $wpdb->query($wpdb->prepare(
                'INSERT IGNORE INTO ' . janasainyam_subscribers_table() . ' (email, source, created_at) VALUES (%s, %s, %s)',
                $email,
                $source,
                current_time('mysql', true)
            ));
            return janasainyam_fresh(new WP_REST_Response(['ok' => true, 'already' => !$inserted]));
        },
    ]);

    // GET /wp-json/janasainyam/v1/subscribers – the full list, newest first (editors only).
    register_rest_route('janasainyam/v1', '/subscribers', [
        'methods' => 'GET',
        'permission_callback' => 'janasainyam_can_edit',
        'callback' => function () {
            global $wpdb;
            $rows = $wpdb->get_results(
                'SELECT id, email, source, created_at FROM ' . janasainyam_subscribers_table() . ' ORDER BY id DESC',
                ARRAY_A
            );
            $list = array_map(function ($r) {
                return [
                    'id' => (int) $r['id'],
                    'email' => $r['email'],
                    'source' => $r['source'],
                    'createdAt' => str_replace(' ', 'T', $r['created_at']) . 'Z',
                ];
            }, $rows ?: []);
            return janasainyam_fresh(new WP_REST_Response(['subscribers' => $list, 'total' => count($list)]));
        },
    ]);

    // DELETE /wp-json/janasainyam/v1/subscribers/12 (editors only).
    register_rest_route('janasainyam/v1', '/subscribers/(?P<id>\d+)', [
        'methods' => 'DELETE',
        'permission_callback' => 'janasainyam_can_edit',
        'callback' => function (WP_REST_Request $request) {
            global $wpdb;
            $deleted = $wpdb->delete(janasainyam_subscribers_table(), ['id' => (int) $request['id']], ['%d']);
            return janasainyam_fresh(new WP_REST_Response(['deleted' => (bool) $deleted]));
        },
    ]);

    // Show the count in the normal media API too (the admin portal's edition list reads it).
    register_rest_field('attachment', 'janasainyam_views', [
        'get_callback' => function ($item) {
            return janasainyam_views($item['id']);
        },
        'schema' => ['type' => 'integer', 'context' => ['view', 'edit'], 'readonly' => true],
    ]);
});
