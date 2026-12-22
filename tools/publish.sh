#!/usr/bin/env bash
set -euo pipefail
repo=thinkeeyoung/pass-local
branch=upgrade/offline
base=a7cd721a8ad0514a4b09382ce0170c5a0b246c36
[[ $(gh api user --jq .login) == thinkeeyoung ]]
[[ $(git remote get-url --push origin) == "https://github.com/$repo.git" ]]
[[ -z $(git status --porcelain) ]]
git switch "$branch"
git merge-base --is-ancestor "$base" HEAD
python3 tools/build.py
git diff --exit-code
python3 tests/vectors.py
node tests/browser.cjs
if ! gh api "repos/$repo" --silent; then
  gh repo create "$repo" --public
fi
[[ $(gh api "repos/$repo" --jq '.visibility') == public ]]
git_auth() {
  git -c credential.helper= -c 'credential.helper=!gh auth git-credential' "$@"
}
refs=$(git_auth ls-remote --heads origin)
if [[ -n "$refs" ]]; then
  main=$(awk '$2=="refs/heads/main" {print $1}' <<<"$refs")
  [[ -n "$main" ]]
  git_auth fetch origin main
  git merge-base --is-ancestor "$base" "$main"
  git merge-base --is-ancestor "$main" HEAD
fi
pages=$(gh api "repos/$repo" --jq .has_pages)
if [[ $pages == true ]]; then
  [[ $(gh api "repos/$repo/pages" --jq '[.source.branch,.source.path,.html_url]|join(" ")') == 'main / https://thinkeeyoung.github.io/pass-local/' ]]
fi
git_auth push origin "$branch:refs/heads/$branch"
git show-ref --verify --quiet refs/heads/main || git branch main "$base"
git switch main
git merge --ff-only "$branch"
git_auth push origin main:refs/heads/main
if [[ $(gh api "repos/$repo" --jq .default_branch) == "$branch" ]]; then
  gh repo edit "$repo" --default-branch main
fi
if [[ "$pages" == false ]]; then
  echo '{"source":{"branch":"main","path":"/"},"build_type":"legacy"}' | gh api "repos/$repo/pages" -X POST --input - --silent
fi
for attempt in {1..40}; do
  result=$(gh api "repos/$repo/pages/builds/latest" --jq '[.status,.commit]|join(" ")' || true)
  if [[ "$result" == "built $(git rev-parse HEAD)" ]]; then
    node tests/live.cjs
    git rev-parse HEAD
    exit 0
  fi
  sleep 15
done
echo 'Pages build not verified' >&2
exit 1
