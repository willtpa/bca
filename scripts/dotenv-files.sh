#!/bin/bash

set -e

usage() {
    echo "Usage: $0 <enc|dec> <development|staging|uat|production>" ; exit 2
}

if [[ $# -lt 2 ]]; then
    usage
fi

action=$1
env=$2

if [[ $action = "dec" ]]; then
    openssl enc -d -aes-256-cbc -md sha512 -pbkdf2 -in ./dist/config/enc/dotenv.$env.enc -out .env -pass env:ENC_PASS
elif [[ $action = "enc" ]]; then
    openssl enc -e -aes-256-cbc -md sha512 -pbkdf2 -in .env.$env -out ./src/config/enc/dotenv.$env.enc -pass env:ENC_PASS
else
    usage
fi
