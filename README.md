# appfocused.com

The Appfocused website, built with [Astro](https://astro.build).

## Working on it

You need Node 22.23.4 or later.

```sh
npm ci
npm run dev      # local server with live reload
npm run build    # type check, then build into dist/
npm run preview  # serve the build
npm run format   # format the source
```

## Where things are

- `src/site.ts`: company details and the main menu
- `src/styles/tokens.css`: colours, spacing and corners from the design system
- `src/styles/global.css`: type, layout, box and button styles
- `src/layouts/Layout.astro`: the frame around every page
- `infrastructure`: scripts that set up and run deployment
- `src/data/blog`: blog articles, one folder each. The folder name is the address

## Deployment

Every merge to `master` builds the site and puts it live. It is hosted on AWS: an
S3 bucket behind CloudFront. `/api/*`, which the contact form uses, goes to a
separate service and is not part of a deployment.

GitHub signs in to AWS for each deployment, so no AWS keys are stored anywhere.
To set that up, run `infrastructure/setup-deploy-access.sh` once in AWS
CloudShell and save the five values it prints as
[repository variables](https://github.com/appfocused/appfocused.com/settings/variables/actions).

Deployments only change or remove files that a deployment published. Anything
else in the bucket stays, including files left from the old Gatsby site. The
backup bucket lists those in `other-files.txt`.

### Going back

- **Quickly:** open the deployment to undo under
  [Actions](https://github.com/appfocused/appfocused.com/actions), and copy the
  number at the end of its address. Then run "Restore an earlier site" with that
  number. Each deployment first saves the bucket in a private backup bucket in
  the same AWS account, for 90 days.
- **For good:** also revert the pull request on GitHub and merge the revert.
  Otherwise the next merge brings the change back.

### The old setup

The old `develop` branch still has a Travis configuration that empties the live
bucket before uploading. Do not push to `develop` until Travis is confirmed to
have no access to this repository or the bucket.
