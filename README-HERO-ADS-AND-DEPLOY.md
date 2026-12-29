PSS MAT SHOP — HERO ADS + GITHUB PAGES FIX

1) GITHUB PAGES 404
This ZIP is intentionally packaged with index.html at the ZIP ROOT.
Extract the ZIP, open the extracted folder, and upload the CONTENTS of that folder
(index.html, css/, js/, images/, .nojekyll, etc.) to the ROOT of the GitHub repository.
Do NOT upload the containing folder as one nested folder.

In GitHub: Repository → Settings → Pages → Build and deployment:
- Source: Deploy from a branch
- Branch: main (or your publishing branch)
- Folder: / (root)
Save, then wait for the Pages deployment to complete.
Expected site: https://aungmyinthuz.github.io/01_PSS_Os/

2) GOOGLE OAUTH 404
The website URL above is the OAuth redirect target. In Supabase → Authentication → URL Configuration:
- Site URL: https://aungmyinthuz.github.io/01_PSS_Os/
- Redirect URL allowlist: https://aungmyinthuz.github.io/01_PSS_Os/
- Also add: https://aungmyinthuz.github.io/01_PSS_Os/**

In Google Cloud → APIs & Services → Credentials → OAuth 2.0 Client:
- Authorized JavaScript origin: https://aungmyinthuz.github.io
- Authorized redirect URI: copy the exact Supabase callback URL shown in Supabase → Authentication → Providers → Google.
  It is NOT the GitHub Pages URL.

3) HERO ADS
Run sql/HERO_ADS_FIX.sql in Supabase SQL Editor while signed in as project owner.
This creates the public ad-images bucket, admin-only upload/write policies, public read access,
hero_ads read/write policies, and a unique slot index needed for saving ad slots.

Then deploy this ZIP's files to the GitHub repository root. In Admin → Ads:
- Upload an image (JPG/PNG/WEBP/GIF, max 5 MB)
- Optionally choose a product, OR leave Product unlinked
- Optionally enter an external http(s) link (Google Maps, TikTok, website)
- Click Save All Ads
An empty product selection is saved as SQL NULL, not an empty UUID string.

IMPORTANT
The SQL fix assumes the main PSS Mat Shop schema and public.is_pss_admin() function already exist.
Do not run this on an unrelated Supabase project.
