#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(git rev-parse --show-toplevel 2>/dev/null || true)"

usage() {
  cat <<'EOF'
Usage: pnpm run session:new -- <task-name>

Creates a sibling Git worktree from the local staging branch using a
codex/goldie/<task-name>-YYYYMMDD branch name and copies common local env files
from the primary checkout when they exist.

Optional environment variables:
  WORKTREE_PATH     Override the generated worktree path.
  DATE_SUFFIX       Override the YYYYMMDD suffix.
  EXTRA_ENV_FILES   Comma-separated extra env files to copy.
EOF
}

slugify() {
  printf '%s' "$1" \
    | tr '[:upper:]' '[:lower:]' \
    | sed -E 's/[^a-z0-9]+/-/g; s/^-+//; s/-+$//; s/-+/-/g'
}

copy_env_file() {
  local source_root="$1"
  local target_root="$2"
  local relative_path="$3"

  if [[ -f "${source_root}/${relative_path}" ]]; then
    cp "${source_root}/${relative_path}" "${target_root}/${relative_path}"
    printf 'Copied %s\n' "$relative_path"
    return 0
  fi

  return 1
}

if [[ -z "$ROOT_DIR" ]]; then
  echo "Run this script from inside the repository."
  exit 1
fi

if [[ "${1:-}" == "--" ]]; then
  shift
fi

task_name="${1:-}"
if [[ -z "$task_name" || "$task_name" == "--help" || "$task_name" == "-h" ]]; then
  usage
  if [[ -z "$task_name" ]]; then
    exit 1
  fi
  exit 0
fi

if ! git -C "$ROOT_DIR" show-ref --verify --quiet refs/heads/staging; then
  echo "Local branch 'staging' does not exist. Create or sync it before running this helper."
  exit 1
fi

primary_checkout="$(
  git -C "$ROOT_DIR" worktree list --porcelain \
    | awk '/^worktree / { print substr($0, 10); exit }'
)"

slug="$(slugify "$task_name")"
if [[ -z "$slug" ]]; then
  echo "Task name must contain at least one letter or number."
  exit 1
fi

date_suffix="${DATE_SUFFIX:-$(date +%Y%m%d)}"
branch_name="codex/goldie/${slug}-${date_suffix}"
repo_name="$(basename "$primary_checkout")"
parent_dir="$(dirname "$primary_checkout")"
worktree_path="${WORKTREE_PATH:-${parent_dir}/${repo_name}-${slug}-${date_suffix}}"

if git -C "$ROOT_DIR" show-ref --verify --quiet "refs/heads/${branch_name}"; then
  echo "Branch already exists: ${branch_name}"
  exit 1
fi

if [[ -e "$worktree_path" ]]; then
  echo "Path already exists: ${worktree_path}"
  exit 1
fi

git -C "$ROOT_DIR" worktree add -b "$branch_name" "$worktree_path" staging

env_files=(
  ".env"
  ".env.local"
  ".env.development.sync"
  ".env.preview.sync"
)

if [[ -n "${EXTRA_ENV_FILES:-}" ]]; then
  IFS=',' read -r -a extra_env_files <<< "${EXTRA_ENV_FILES}"
  for extra_env_file in "${extra_env_files[@]}"; do
    if [[ -n "$extra_env_file" ]]; then
      env_files+=("$extra_env_file")
    fi
  done
fi

copied_count=0
for env_file in "${env_files[@]}"; do
  if copy_env_file "$primary_checkout" "$worktree_path" "$env_file"; then
    copied_count=$((copied_count + 1))
  fi
done

printf '\nCreated worktree: %s\n' "$worktree_path"
printf 'Branch: %s\n' "$branch_name"
printf 'Base branch: staging (%s)\n' "$(git -C "$worktree_path" rev-parse --short HEAD)"

if [[ "$copied_count" -eq 0 ]]; then
  echo "Copied env files: none found in primary checkout"
else
  printf 'Copied env files: %s\n' "$copied_count"
fi

printf '\nNext:\n'
printf '  cd %q\n' "$worktree_path"
