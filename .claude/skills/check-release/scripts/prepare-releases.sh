#!/bin/sh
# Usage: prepare-releases.sh <folder>
# Checks out the last release and origin/main in <folder>/last-release and <folder>/next-release,
# then installs and builds both.
set -eu

folder=${1:?Usage: prepare-releases.sh <folder>}

git fetch --quiet --tags origin
last_release_tag=$(git describe --tags --abbrev=0 --match 'v*' origin/main)
repository=$(git rev-parse --path-format=absolute --git-common-dir)

check_out_and_build() {
  commit=$(git rev-parse "$1^{commit}")
  release_folder=$2
  # A clone and not an archive: a test of the project lists the files that git tracks.
  git clone --quiet --local --no-checkout "$repository" "$release_folder"
  git -C "$release_folder" checkout --quiet --detach "$commit"
  # mise refuses the mise.toml of a new folder until it is trusted: the tools are the ones of this checkout.
  mise exec -- pnpm --dir "$release_folder" install --frozen-lockfile --prefer-offline
  mise exec -- pnpm --dir "$release_folder" build
}

mkdir -p "$folder"
check_out_and_build "$last_release_tag" "$folder/last-release"
check_out_and_build origin/main "$folder/next-release"

echo "last-release: $last_release_tag"
echo "next-release: $(git -C "$folder/next-release" rev-parse --short HEAD)"
