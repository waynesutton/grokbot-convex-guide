# How to ship with Convex and Grok Bot

You will end up with a working web app, with a database and live updates, at a public `https://<name>.convex.site` link you can share. No Convex experience is needed, and you can start without an account.

## Pick a starting point

The **Apps template** is the recommended start for a new app: [x.ai/bot/OPLop__-mqSsyQheR5JYv](https://x.ai/bot/OPLop__-mqSsyQheR5JYv). Per its listing, it builds a Vite + React + TypeScript app on Convex, reads the current Convex docs first, develops on an anonymous local deployment, and hosts the frontend on Convex.

The **Convex plugin** works for a new or an existing app: [x.ai/bot/plugin/233](https://x.ai/bot/plugin/233). It gives your bot Convex tools: list functions and tables, read data and logs, run functions.

## Build a new app

Add the template or the plugin, then tell your bot what to build:

```
Build me a [your idea] app on Convex with a Vite, React and TypeScript frontend. Check the current Convex docs first, develop on an anonymous local deployment, and keep it running so I can try it.
```

When it works, do the setup below, then ask:

```
Deploy this app to production on Convex, host the frontend with @convex-dev/static-hosting, and give me the https://....convex.site link.
```

## Add Convex to an app you already have

1. Add the Convex plugin.
2. Ask your bot: `Add Convex to this project: npm install convex, run npx convex dev, and create a first table and function.`
3. Then: `Use the Convex tools to list my functions, add a row, and read it back.`

## First-time Convex setup

1. **Start with no account.** `npx convex dev` runs a local Convex backend on your computer (about 5 seconds the first time). The app works on your machine only.
2. **Make an account** when you want a public link: [dashboard.convex.dev](https://dashboard.convex.dev). The dashboard shows your tables, functions, logs and deployments.
3. **Log in.** `npx convex login --device-name my-laptop` prints a web address and a code. Open it in a browser and approve it (the code lasts about 5 minutes). Then `npx convex dev --configure new` creates your project and a cloud dev deployment.
4. **Deploy.** `npx convex deploy -y` creates the production deployment. The `.convex.cloud` address is where your app's code talks to the database. The `.convex.site` address serves your website. A deploy key is a password that lets a machine with no login push code, such as a cloud agent. On your own computer you do not need one.
5. **Host the frontend.** `npm install @convex-dev/static-hosting`, then `npx @convex-dev/static-hosting setup`, then `npx @convex-dev/static-hosting deploy --skip-convex`. It prints your link as "Frontend:" in about 10 seconds.

## Share it

Send `https://<your-production-name>.convex.site`. A local deployment has no public address, so it cannot be shared.

## Dev and production

- **Dev deployment:** build and test here. All the plugin tools work: `status`, `functionSpec`, `tables`, `run`, `data`, `logs`, `insights`.
- **Production deployment:** serves your `convex.site` link. The plugin treats it as read-only. Only `functionSpec`, `tables` and `insights` work, and `run`, `data` and `logs` are refused. Deploy and run on production with the CLI.
- Dev and production keep separate data.

## Troubleshooting

- **"Cannot prompt for input in non-interactive terminals":** your bot needs flags. Use `npx convex deploy -y` and `npx convex login --device-name <name>`.
- **Deploy says you are developing anonymously and asks for `npx convex login`:** expected until you finish steps 2 and 3 of the first-time setup.
- **The app stops when the terminal closes:** the local backend only runs while `npx convex dev` is running.
- **"cannot be used with production deployments" from the plugin:** use the dev deployment for `run`, `data` and `logs`.
- **Plugin `insights` fails on a local deployment:** it needs a cloud deployment. `logs` also came back empty locally in testing and showed the log line on cloud dev.
- **The dashboard will not open a local deployment:** Safari and Brave block it. Use Chrome or Firefox.

## Links

- [Convex plugin](https://x.ai/bot/plugin/233) and [Apps template](https://x.ai/bot/OPLop__-mqSsyQheR5JYv)
- Docs: [llms.txt](https://docs.convex.dev/llms.txt), [React quickstart](https://docs.convex.dev/quickstart/react), [agent plugins](https://docs.convex.dev/ai/convex-plugins), [agent mode and local deployments](https://docs.convex.dev/cli/agent-mode), [deploy keys](https://docs.convex.dev/cli/deploy-key-types), [static hosting](https://www.npmjs.com/package/@convex-dev/static-hosting)

## What was tested

Run on a fresh machine on 3 Dec 2026: scaffold, anonymous local deploy, cloud project, production deploy, static hosting and the plugin tools. Not run end to end: the Apps template (the description above is from its listing page), and the step from an anonymous project to a logged-in one.

<details>
<summary>Publish your app to GitHub from Grok Bot</summary>

Grok Bot's own computer has no GitHub sign-in, and the GitHub connector we used can read repositories and work with issues, pull requests and branches but has no tool that pushes files. So the push happens on your computer, which already knows your GitHub login. Grok Bot builds one clean commit, hands it over as a git bundle, and runs the push there after you approve each command.

**What you need.** An empty repository you created on github.com. A Mac connected to Grok Bot (it is listed under Settings, Computer) with git installed and already able to push to GitHub. We tested on a Mac. Never put a GitHub token on Grok Bot's computer: every Bot on your account shares it.

**Send this to Grok Bot.** Fill in your project folder and repository.

```
Publish /workspace/<project> to https://github.com/<you>/<repo> on branch main. First run a security review and add a .gitignore that covers .env* and node_modules, plus a LICENSE and README. Never commit deploy keys, tokens or personal paths. Make one clean commit authored with my GitHub noreply email, bundle it, copy the bundle to my computer, and ask me before every command you run there. Show me what will be pushed and wait for my go.
```

**What Grok Bot does:**

1. Reviews the project for secrets and adds the files above.
2. Commits on `main` with your noreply address, which is `<id>+<you>@users.noreply.github.com`. Your numeric id is at `https://api.github.com/users/<you>`.
3. Packs it on its computer: `git bundle create repo.bundle main`
4. Copies `repo.bundle` to your computer and, one approved command at a time, runs this there:

```
git clone -b main repo.bundle <dir> && cd <dir> && git remote set-url origin https://github.com/<you>/<repo>.git && git push -u origin main
```

**Update the repository later.** Ask Grok Bot to publish your changes. It makes a small bundle of only what GitHub does not have yet, using the commit you last pushed:

```
git bundle create upd.bundle <lastpushed>..main
```

On your computer it then runs this inside the clone, again with your approval:

```
git pull --ff-only upd.bundle main && git push
```

If the clone is missing the `<lastpushed>` commit, the pull stops without changing anything. Ask Grok Bot to send a fresh full bundle instead.

**Stay safe.** Read the security review before anything leaves the computer. Check that `.env*` is ignored and that no deploy key is in the history. Approve commands one at a time, and look at the remote URL before the first push. Under Settings, Computer, Your computer, the default is Ask every time. Leave it that way.

**Other ways.** Running `gh auth login` on Grok Bot's computer would let it push directly, but we have not tested it, and it leaves a GitHub login on a computer shared by all your Bots. If your GitHub connector lists a tool that writes files or pushes commits, Grok Bot may be able to push without your computer. Ours did not have one, so we did not test that either.

</details>
