#!/bin/bash
# Puts a commit of /srv/fair-guess/repo.git on the site: deploy.sh [commit], by default the newest one of main. A commit
# that was built before is only switched to. When a part does not work afterwards, the version from before comes back.
set -euo pipefail

ROOT=/srv/fair-guess
SETTINGS=/etc/fair-guess
BUILDER=fair-guess-build
SOURCE=/var/lib/$BUILDER/source
PARTS=(fair-guess-indexer fair-guess-web fair-guess-keeper)
KEPT_VERSIONS=3

stop() {
	echo "$1" >&2
	exit 1
}

[ "$(id -u)" = 0 ] || stop "Run this as root."
for file in site.env keeper.env; do
	[ -s "$SETTINGS/$file" ] || stop "$SETTINGS/$file is missing. server/README.md says what belongs in it."
done
# shellcheck source=/dev/null
. "$SETTINGS/site.env"
export SITE_ADDRESS="${SITE_ADDRESS:?is missing in $SETTINGS/site.env}"
grep -q '^import sites/\*\.caddy' /etc/caddy/Caddyfile || stop '/etc/caddy/Caddyfile has no line "import sites/*.caddy".'

# Held until this script ends. The build gets no copy of it, because it can outlive the script.
exec 9>"$ROOT/deploy.lock"
flock -n 9 || stop "Another deployment is running."

commit=$(git --git-dir="$ROOT/repo.git" rev-parse --verify "${1:-main}^{commit}")
# The pages contain the address of the site, so another address needs another build.
release=$ROOT/releases/$commit-$SITE_ADDRESS
before=$(readlink -e "$ROOT/current" || true)

# A deployment that was cut off can leave its build running, and that would still write into the source.
end_builds() {
	while pkill -KILL -u "$BUILDER"; do sleep 0.2; done
}

# Packages may run code while they are installed, so a user without access to anything else builds. Root then takes only
# the finished programs, which nobody else can change.
build() {
	local web=$SOURCE/apps/web new=$release.new
	end_builds
	rm -rf "$SOURCE" "$new"
	runuser -u "$BUILDER" -- mkdir "$SOURCE"
	git --git-dir="$ROOT/repo.git" archive "$commit" | runuser -u "$BUILDER" -- tar -x -C "$SOURCE"
	runuser -u "$BUILDER" -- env -i --chdir="$SOURCE" HOME="/var/lib/$BUILDER" PATH=/usr/bin:/bin CI=true \
		NEXT_TELEMETRY_DISABLED=1 NEXT_PUBLIC_SITE_URL="https://$SITE_ADDRESS" bash -euc '
			set -a; . server/public.env; set +a
			pnpm install --frozen-lockfile
			pnpm build
		' 9>&-
	end_builds

	install -d "$new"
	cp -R "$web/.next/standalone" "$new/web"
	# A page that was opened before the deployment still asks for the files of its own version, so they stay for a week.
	local static=web/apps/web/.next/static
	install -d "$new/$static"
	if [ -d "$before/$static" ]; then
		cp -Rp "$before/$static/." "$new/$static/"
		find "$new/$static" -type f -mtime +7 -delete
	fi
	cp -R "$web/.next/static/." "$new/$static/"
	cp -R "$web/public" "$new/web/apps/web/public"
	cp -R "$SOURCE/apps/indexer/dist" "$new/indexer"
	cp -R "$SOURCE/apps/keeper/dist" "$new/keeper"
	cp -R "$SOURCE/server" "$new/server"
	chown -Rh root:root "$new"
	chmod -R u=rwX,go=rX "$new"
	mv "$new" "$release"
	rm -rf "$SOURCE"
}

caddy_is_current() {
	local pid
	pid=$(systemctl show --property MainPID --value caddy)
	cmp -s "$1/server/caddy/sites/fair-guess.caddy" /etc/caddy/sites/fair-guess.caddy &&
		cmp -s "$1/server/systemd/caddy.service.d/fair-guess.conf" /etc/systemd/system/caddy.service.d/fair-guess.conf &&
		tr '\0' '\n' 2>/dev/null <"/proc/$pid/environ" | grep -qxF "SITE_ADDRESS=$SITE_ADDRESS"
}

# A restart keeps the count of crashes, so keeper_runs would blame a version for those of the one before. On the first
# deployment nothing is running yet, and there is nothing to forget.
forget_crashes() {
	systemctl reset-failed "${PARTS[@]}" 2>/dev/null || true
}

activate() {
	# Without its control port, Caddy needs a restart for new settings. That ends all open connections, also those of
	# other sites, so it happens only when something changed.
	local caddy=restart
	if caddy_is_current "$1"; then caddy=start; fi

	ln -sfn "$1" "$ROOT/current.new" &&
		mv -T "$ROOT/current.new" "$ROOT/current" &&
		install -D -m 644 "$1/server/caddy/sites/fair-guess.caddy" /etc/caddy/sites/fair-guess.caddy &&
		cp -r "$1/server/systemd/." /etc/systemd/system/ &&
		systemctl daemon-reload &&
		systemctl start fair-guess-migrate &&
		systemctl enable --quiet "${PARTS[@]}" &&
		forget_crashes &&
		systemctl restart "${PARTS[@]}" &&
		systemctl enable --quiet --now fair-guess-backup.timer &&
		systemctl "$caddy" caddy
}

answer() {
	if ! curl -fsS --retry 60 --retry-delay 2 --retry-max-time 120 --retry-all-errors --max-time 10 "$@" 2>/dev/null; then
		echo "No good answer from ${!#}." >&2
		return 1
	fi
}

# An indexer that starts empty first copies the events of a week, which takes about a minute.
indexer_follows() {
	local behind
	for _ in $(seq 60); do
		behind=$(answer http://127.0.0.1:3101/api/health | tr -dc 0-9)
		[ -n "$behind" ] || return 1
		if [ "$behind" -lt 60 ]; then return; fi
		sleep 3
	done
	echo "The indexer is $behind seconds behind." >&2
	return 1
}

keeper_runs() {
	if ! systemctl is-active --quiet fair-guess-keeper ||
		[ "$(systemctl show --property NRestarts --value fair-guess-keeper)" != 0 ]; then
		echo "The keeper does not keep running." >&2
		return 1
	fi
}

works() {
	indexer_follows &&
		answer -o /dev/null http://127.0.0.1:3100/ &&
		# On the first deployment Caddy still has to fetch its certificate. Of an option given twice, curl uses the last.
		answer -o /dev/null --retry 150 --retry-max-time 300 \
			--resolve "$SITE_ADDRESS:443:127.0.0.1" "https://$SITE_ADDRESS/api/health" &&
		sleep 5 &&
		keeper_runs
}

[ -d "$release" ] || build
caddy validate --adapter caddyfile --config "$release/server/caddy/sites/fair-guess.caddy" >/dev/null 2>&1 ||
	stop "Caddy does not accept server/caddy/sites/fair-guess.caddy, so nothing was changed."

if ! { activate "$release" && works; }; then
	echo "Commit $commit does not work. The reason is in: journalctl -u 'fair-guess-*' -n 50" >&2
	if [ -n "$before" ] && [ "$before" != "$release" ]; then
		if activate "$before" && works; then
			echo "Went back to $(basename "$before")." >&2
		else
			echo "The version from before does not work either." >&2
		fi
	fi
	exit 1
fi
echo "https://$SITE_ADDRESS runs commit $commit."

# The version in use counts as the newest, also after going back to an older one.
touch "$release"
find "$ROOT/releases" -mindepth 1 -maxdepth 1 -printf '%T@ %p\n' | sort -rn | tail -n "+$((KEPT_VERSIONS + 1))" |
	cut -d' ' -f2- | xargs -r rm -rf
