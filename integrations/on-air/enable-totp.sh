# Run in Google Cloud Shell as the owner of the ON AIR project.
# Keep the current provider configuration and change only TOTP.
(
  set -euo pipefail
  project=seeya-on-air
  url="https://identitytoolkit.googleapis.com/admin/v2/projects/$project/config"
  request() {
    curl --fail-with-body -sS -H "Authorization: Bearer $(gcloud auth print-access-token)" \
      -H "X-Goog-User-Project: $project" -H "Content-Type: application/json" "$@"
  }
  mfa=$(request "$url?fields=mfa" | jq -ce '.mfa // {}')
  payload=$(jq -cn --argjson mfa "$mfa" '{
    mfa: ($mfa | .providerConfigs = (
      [(.providerConfigs // [])[] | select(has("totpProviderConfig") | not)] +
      [{state:"ENABLED",totpProviderConfig:{adjacentIntervals:1}}]
    ))
  }')
  request -X PATCH "$url?updateMask=mfa&fields=mfa" -d "$payload" |
    jq -e '.mfa.providerConfigs[] | select(.state == "ENABLED" and has("totpProviderConfig"))'
  echo "SEEYA ON AIR - Google OTP enabled"
)
