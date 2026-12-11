#!/usr/bin/env bash
# 사용법: bash scripts/with-retry.sh <명령...>
# 실패하면(Gemini 서버 혼잡 등) 잠시 쉰 뒤 같은 명령을 다시 실행한다. 생성기는 이미 만든 것은 건너뛰고 빠진 것만 채운다.
tries=${RETRY_TRIES:-3}; wait=${RETRY_WAIT:-300}
for i in $(seq 1 "$tries"); do
  if "$@"; then exit 0; fi
  echo "::warning::실패 ($i/$tries): $*"
  [ "$i" -lt "$tries" ] && { echo "${wait}초 뒤 다시 시도합니다."; sleep "$wait"; }
done
exit 1
