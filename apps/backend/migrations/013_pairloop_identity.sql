-- The product is now Pairloop: clients sign in as pairloop-* with pairloop* callbacks. The former
-- multai-* pairs stay valid so flows already in progress during the rename can still complete.
ALTER TABLE oauth_flows DROP CONSTRAINT oauth_flows_desktop_identity_check;
ALTER TABLE oauth_flows ADD CONSTRAINT oauth_flows_desktop_identity_check CHECK (
  (desktop_client_id = 'pairloop-desktop-development' AND desktop_callback_uri = 'pairloop-dev://auth/callback')
  OR (desktop_client_id = 'pairloop-desktop' AND desktop_callback_uri = 'pairloop://auth/callback')
  OR (desktop_client_id = 'pairloop-companion-android-development' AND desktop_callback_uri = 'pairloop-companion-dev://auth/callback')
  OR (desktop_client_id = 'pairloop-companion-android' AND desktop_callback_uri = 'pairloop-companion://auth/callback')
  OR (desktop_client_id = 'pairloop-companion-web-development' AND desktop_callback_uri ~ '^http(s)?://[A-Za-z0-9.:\[\]-]+/app/(auth)?$')
  OR (desktop_client_id = 'pairloop-companion-web' AND desktop_callback_uri ~ '^https://[A-Za-z0-9.-]+/app/(auth)?$')
  OR (desktop_client_id = 'multai-desktop-development' AND desktop_callback_uri = 'multai-dev://auth/callback')
  OR (desktop_client_id = 'multai-desktop' AND desktop_callback_uri = 'multai://auth/callback')
  OR (desktop_client_id = 'multai-companion-android-development' AND desktop_callback_uri = 'multai-companion-dev://auth/callback')
  OR (desktop_client_id = 'multai-companion-android' AND desktop_callback_uri = 'multai-companion://auth/callback')
  OR (desktop_client_id = 'multai-companion-web-development' AND desktop_callback_uri ~ '^http(s)?://[A-Za-z0-9.:\[\]-]+/app/(auth)?$')
  OR (desktop_client_id = 'multai-companion-web' AND desktop_callback_uri ~ '^https://[A-Za-z0-9.-]+/app/(auth)?$')
);
