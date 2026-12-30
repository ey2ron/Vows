# Hosting Choose Forever

Each row is a separate static site served at the root of its hostname. The addresses below are planned destinations. Running a build does not publish it.

| Host | npm build arguments | Publish directory |
| --- | --- | --- |
| chooseforever.ph | `npm run build` | `dist/landing/` |
| weddings.chooseforever.ph | `npm run build -- showroom weddings` | `dist/showrooms/weddings/` |
| birthdays.chooseforever.ph | `npm run build -- showroom birthdays` | `dist/showrooms/birthdays/` |
| debut.chooseforever.ph | `npm run build -- showroom debut` | `dist/showrooms/debut/` |
| baptism.chooseforever.ph | `npm run build -- showroom baptism` | `dist/showrooms/baptism/` |
| baby.chooseforever.ph | `npm run build -- showroom baby` | `dist/showrooms/baby/` |
| corporate.chooseforever.ph | `npm run build -- showroom corporate` | `dist/showrooms/corporate/` |
| kentandmarie.chooseforever.ph (example) | `npm run build -- client weddings kentandmarie` | `dist/clients/weddings/kentandmarie/` |

## Prepare

1. Install with `npm ci` from the repository root. Run `npm test`, `npm run build:all` and `npm run test:e2e`. Use `npm run preview:all` for manual review. Local previews link to one another on ports 4173–4179. On other hostnames, builds link to the planned HTTPS domains.
2. Assign a static hosting project or origin to each hostname. Publish only its row's directory. Never upload the entire repository or the whole dist tree. Individual public builds leave all sibling outputs alone. Rebuild every consumer when shared code changes.
3. Verify the parent domain with the host. Use the provider's apex record instructions and configure the corresponding subdomain records for each site. Reserve www and collection names. Each client requires a unique label across all categories. Reject unknown hosts. For private invitations configure access control before uploading client content.
4. Enable HTTPS and verify the certificate for every intended host. Redirect HTTP to HTTPS and www to the main catalogue. Configure HTML for revalidation, hashed bundles for long caching and unversioned public assets for revalidation.

## Release and rollback

- Keep the previous approved output and source revision for each host. Publish showrooms first, verify direct entry and return navigation, then publish the catalogue. If migrating a previous wedding homepage, share updated wedding links including any invitation fragment.
- Check phone and desktop, direct invitation links, fonts and artwork, browser errors and 404s. Test without WebGL and with reduced motion. Confirm the catalogue and teaser pages make no wedding scene requests. Check teaser pages retain noindex.
- Roll back an affected site by republishing its previous approved directory to the same hostname. Revalidate cached HTML and public assets and repeat the checks. If a shared change was released across several sites, restore the matching set together.
