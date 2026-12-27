#!/bin/sh
# Usage: prepare-releases.sh <folder>
# Checks out the last release and origin/main in <folder>/last-release and <folder>/next-release,
# installs both, builds the last one, and builds and extracts the archive of the next one, which is
# what the user installs, in <folder>/archive/hopla.
set -eu

folder=${1:?Usage: prepare-releases.sh <folder>}

git fetch --quiet --tags origin
last_release_tag=$(git describe --tags --abbrev=0 --match 'v*' origin/main)
repository=$(git rev-parse --path-format=absolute --git-common-dir)

check_out_and_install() {
  commit=$(git rev-parse "$1^{commit}")
  release_folder=$2
  # A clone and not an archive: a test of the project lists the files that git tracks.
  git clone --quiet --local --no-checkout "$repository" "$release_folder"
  git -C "$release_folder" checkout --quiet --detach "$commit"
  # mise refuses the mise.toml of a new folder until it is trusted: the tools are the ones of this checkout.
  mise exec -- pnpm --dir "$release_folder" install --frozen-lockfile --prefer-offline
}

mkdir -p "$folder"
check_out_and_install "$last_release_tag" "$folder/last-release"
mise exec -- pnpm --dir "$folder/last-release" build

check_out_and_install origin/main "$folder/next-release"
mise exec -- sh -c 'cd "$1" && mise-tasks/archive' sh "$folder/next-release"
# Outside of next-release, whose node_modules would hide a dependency that the archive does not hold.
mkdir "$folder/archive"
tar -xzf "$folder"/next-release/dist/hopla-*.tar.gz -C "$folder/archive"

echo "last-release: $last_release_tag"
echo "next-release: $(git -C "$folder/next-release" rev-parse --short HEAD)"
