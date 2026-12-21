#!/usr/bin/env bash
# git commit 직전에 동기화·합치기 테스트를 돌린다 (test/README.md: "커밋 전에 반드시 돌린다").
# 실패하면 커밋을 막고(exit 2) 실패 내용을 Claude 에게 돌려준다. 테스트는 1초도 안 걸린다.
input=$(cat)
cmd=$(printf '%s' "$input" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{process.stdout.write(JSON.parse(s).tool_input.command||"")}catch{}})')
case "$cmd" in
  *"git commit"*|*"git -C"*" commit"*) ;;
  *) exit 0 ;;
esac
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
if ! out=$(node --test 'test/*.test.mjs' 2>&1); then
  echo "커밋 전 테스트 실패 — 고친 뒤 다시 커밋하세요:" >&2
  printf '%s\n' "$out" | grep -E '^not ok|fail|Error' | head -40 >&2
  exit 2
fi
exit 0
