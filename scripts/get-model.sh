#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p data/models
check() { printf '%s  %s\n' "$1" "$2" | shasum -a 256 -c -; }
fetch_model() {
 path=data/models/$1.gguf
 if [ -f "$path" ]; then
   check "$2" "$path"
   return
 fi
 for attempt in 1 2 3; do
   curl --proto '=https' --proto-redir '=https' -fL --retry 2 -C - "$3" -o "$path.part" && break
 done
 check "$2" "$path.part"
 mv "$path.part" "$path"
}
fetch_model qwen35-4b 00fe7986ff5f6b463e62455821146049db6f9313603938a70800d1fb69ef11a4 'https://huggingface.co/unsloth/Qwen3.5-4B-GGUF/resolve/e87f176479d0855a907a41277aca2f8ee7a09523/Qwen3.5-4B-Q4_K_M.gguf'
fetch_model qwen3 9465e63a22add5354d9bb4b99e90117043c7124007664907259bd16d043bb031 'https://huggingface.co/Qwen/Qwen3-0.6B-GGUF/resolve/main/Qwen3-0.6B-Q8_0.gguf'
