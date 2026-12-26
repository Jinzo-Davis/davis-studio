#!/usr/bin/env bash
# Dịch libcdr sang WebAssembly. Chỉ cần chạy lại khi đổi phiên bản thư viện hoặc sửa cau-noi.cpp:
#   cong-cu/cdr/dich.sh <thư mục làm việc trống>
# Cần sẵn emcc 7.0.5 trong PATH (emsdk). Kết quả ghi vào ds-file/cdr/.
set -euo pipefail
day=$(cd "$(dirname "$0")" && pwd); ra=$day/../../ds-file/cdr; mkdir -p "$1" "$ra"; cd "$1"
CDR=a0a0b1ceb8b37a2af5e6a0afd33335dc71d6a055 # LibreOffice/libcdr, bản 0.1.11
lay() { # tên, địa chỉ, sha256
  [ -f "$1.tar" ] || curl -fsSL -o "$1.tar" "$2"
  echo "$3  $1.tar" | sha256sum -c --quiet
  rm -rf "$1"; mkdir "$1"; tar xf "$1.tar" -C "$1" --strip 1
}
lay libcdr "https://codeload.github.com/LibreOffice/libcdr/tar.gz/$CDR" 5360e574823647228bfc8130750563792572caa12c9189753d95c9159086283d
lay lcms https://codeload.github.com/mm2/Little-CMS/tar.gz/refs/tags/lcms2.16 cb4bf968aa66e3d5d16d1f094a99595966d4330cbd6be46c66129f2747ad2b0d
lay rev https://sourceforge.net/projects/libwpd/files/librevenge/librevenge-0.0.5/librevenge-0.0.5.tar.xz/download 106d0c44bb6408b1348b9e0465666fa83b816177665a22cd017e886c1aaeeb34
for p in chu-viet chu-nhat anh; do patch -p1 -d libcdr < "$day/$p.patch"; done

co=(-Oz -fexceptions -sUSE_ZLIB=1 -sUSE_BOOST_HEADERS=1 -DNDEBUG -DLIBCDR_BUILD -DLIBREVENGE_BUILD '-DVERSION="0.1.11"' -Ilibcdr/inc -Irev/inc -Ilcms/include -Ilibcdr/src/lib -Irev/src/lib -Wno-everything)
echo 'int main(){}' > e.c; emcc "${co[@]}" e.c -o e.js # tải zlib, boost một lần trước khi dịch song song
rm -rf o; mkdir o
export co_="$(printf '%q ' "${co[@]}")"
ls libcdr/src/lib/*.cpp rev/src/lib/RVNG{BinaryData,DirectoryStream,MemoryStream,OLEStream,Property,PropertyList,PropertyListVector,StreamImplementation,String,SVGDrawingGenerator,StringVector,ZipStream}.cpp lcms/src/*.c "$day/cau-noi.cpp" |
  xargs -P "$(nproc)" -I{} bash -c 'f={}; eval "co=($co_)"; case $f in *.c) emcc "${co[@]}" -c "$f" -o "o/$(basename "$f").o";; *) em++ -std=c++17 "${co[@]}" -c "$f" -o "o/$(basename "$f").o";; esac'
em++ "${co[@]}" o/*.o -o cdr.mjs -sALLOW_MEMORY_GROWTH -sMODULARIZE -sEXPORT_ES6 -sSTACK_SIZE=2MB -sFILESYSTEM=0 -sINCOMING_MODULE_JS_API=wasmBinary -sENVIRONMENT=web,worker -sEXPORTED_FUNCTIONS=_docCdr,_anhCdr,_coAnhCdr,_boAnhCdr,_malloc,_free -sEXPORTED_RUNTIME_METHODS=HEAPU8,UTF8ToString
cp cdr.mjs cdr.wasm "$ra/"
ls -l "$ra"
