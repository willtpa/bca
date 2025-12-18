#!/bin/bash -e

exec $SHELL -l
set -e
echo -e "\e[1m\e[36m Host: $(hostname)\e[0m"
if [ ! -d "$DEST_FOLDER" ]; then
    mkdir -p "$DEST_FOLDER"
fi
cd "$DEST_FOLDER"
echo -e "\e[1m\e[36m Folder: $PWD\e[0m"

DB_PORT=${DB_PORT:-5432}
DB_MIGRATE=${DB_MIGRATE:-yes}

if [ -f .env ]; then
    mv .env .env.$(date +%s).bak
fi

./scripts/dotenv-files.sh dec $NODE_ENV

echo -e "\e[1m\e[36m Node Version: $(node -v)\e[0m"
npm install
#npm audit fix

echo -e "\e[1m\e[36m Running DB migration ...\e[0m"
npx sequelize-cli db:migrate

echo -e "\e[1m\e[36m Starting or reloading services ...\e[0m"
pm2 startOrReload pm2.config.js
