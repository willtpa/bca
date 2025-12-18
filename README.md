# TripleA Blockchain Analysis API

This service contains blockchain analysis tools used for transaction monitoring and AML screening.

Current external providers:
1. Elliptic - used by ScoreSrvc
   - Docs: https://app.elliptic.co/developers/docs, documentation is gated, request access from Compliance
   - Test cases in this repository is stubbed (when possible) or skipped (when not possible) to avoid external dependency during CI/CD pipeline
   - Elliptic does not support testnet transaction screenings, E2E QC only possible on UAT environment using mainnet assets
   - Sample API responses can be found in `/test/fixtures/elliptic...`

## Quick Start

### Dev environment & Tools

Node Version Management
- [nodenv](https://github.com/nodenv/nodenv) - manage mulitple versions of
  the node.js at one single machine.

### Essentials

| Name             | Description                                                                                         |
| ---------------- | --------------------------------------------------------------------------------------------------- |
| node v18.11.0    | node.js. `nodenv install 18.11.0 && nodenv local 18.11.0`                                           |
| postgressql v11+ | PostgreSQL. [Postgres.app](https://postgresapp.com/) or `apt install postgresql postgresql-contrib` |
| .env             | For your local development, please create `.env` file in the root of this repository and add these: <pre>DEV_DB_USER=admin<br>DEV_DB_PASSWORD=abcdefg<br>DEV_DB_NAME=admin<br>DEV_DB_HOST=localhost<br>ELLIPTIC_API_KEY=${ASK WILLYS/ZHIKAI}<br>ELLIPTIC_API_SECRET=${ASK WILLYS/ZHIKAI}<br>DEV_ALERT_CHANNEL_ID=C04G3D64R17<br>OPS_ALERT_CHANNEL_ID=C04FQLHNYUB</pre>Related Section Below: Environment variables management |

### Database
- This repository currently does not interact with DB

## Run
### Local environment

- `npm run dev` - start API server

### Scripts

- `npm run test` - run `mocha` for ALL tests in the repo
- `npm run prebuild` - deletes `/dist`
- `npm run build` - build `/dist` based on the code on current environment

## Development Guides

### Branching Strategy
- Prefer _squashing commits_ during merge and change the commit message to the title of PR
- This is to help future readers with identifying the pull request from gitblame

**Branches** 
- `master`: Development branch
  - Please `checkout` your feature branch from here and develop against this branch
  - Deployment to staging environment is AUTOMATIC
  - If you are testing unstable code, please revert ASAP to prevent merge conflicts
- `v*.**.**`: Production-ready release branches
  - Deployment to production is MANUAL

### Environment variables management

- This repository follows `triplea-card` encryption script to manage env variables for staging and production
- In `/config/enc`, you find the encrypted version of environment variables 
- In `./scripts/deploy.sh`, the `.enc` file for the specified environment is being decrypted

#### Variables
- `ENC_PASS` -> encryption key used to encrypt/decrypt enc
- `environment` -> production | staging | uat, don't need `''/{}`

#### Pre-requisites:
- \** Requires `ENC_PASS` from step 3 onwards, please reach out to Gana
- You probably need to make a separate PR when doing this

#### Steps
1. `rm -rf node_modules` and run `npm i` at the root
2. run `npm run prebuild && npm run build`
3. set encryption key > `export ENC_PASS={ENC_PASS}` 
4. decrypt current .enc file for the specific environment:
   1. run `./scripts/dotenv-files.sh dec {environment}`
   2. you will see `.env.{environment}` file being created at the root
5. update the env variables
6. encrypt the updated `.env.{environment}` file
   1. run `./scripts/dotenv-files.sh dec {environment}`
   2. ensure that `./config/enc/dotenv.{environment}.enc` file has a change
7. commit the updated `.enc` file

### Slack Notification
- Slack notifications are built into this repository to allow you to send error messages to notify developers/ops channel
- It is initialised at `src/index.ts` at build time

**Default Channels**

Staging Environment:
- Dev alerts: https://app.slack.com/client/TKM8CL7S5/C04FLNLGXU4 
- Ops alerts: https://app.slack.com/client/TKM8CL7S5/C04DLPPRSP3 

Production Environment:
- Dev alerts: https://app.slack.com/client/TKM8CL7S5/C04FBH0CAS2 
- Ops alerts: https://app.slack.com/client/TKM8CL7S5/C04FF6RJYUV 

During local development**:
_you have the flexibility to specify your own channel, read next section_
- Dev alerts: https://app.slack.com/client/TKM8CL7S5/C04G3D64R17 
- Ops alerts: https://app.slack.com/client/TKM8CL7S5/C04FQLHNYUB 

#### How to channel slack alerts for this repo to your preferred channels
1. Create a new slack channel
2. Add app: `blockchain-analysis-bot` to channel
3. Get channelId, ref://help.socialintents.com/article/148-how-to-find-your-slack-team-id-and-slack-channel-id
4. Update your `.env` file at root, this would override the default channelId inside config
5. For local development, re-run `npm run dev`

### Database
- TBC lol


### V2 Scoring Logic
Refer to this https://docs.google.com/spreadsheets/d/1wHgvvTAvg4P5sZU7QDDv8dCF2nbyQhRTQ2b0c6z9YPs/edit?usp=sharing for V2 Scoring Logic.
follows the AML Policy as per 202212 AML monitoring procedure v.1.0.docx

### V3 Scoring Logic
Refer to this https://triplea.atlassian.net/wiki/spaces/TP/pages/314310657/draft+Blockchain+analytics+-+July+2023


### File Structure
|- v1
|  |- controllers
|  |  |- score.ts
|  |- services
|  |  |- score.ts
|  |- utils
|  |  |- elliptic
|  |  |- |- index
|- v2
|  |- controllers
|  |  |- score.ts
|  |- services
|  |  |- score.ts
|- controllers
|  |- base.ts
|  |- index.ts
|- services
|  |- base.ts
|  |- index.ts
|- utils
|  |- elliptic
|  |  |- index.ts