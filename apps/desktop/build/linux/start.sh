#!/bin/sh
# Starts Protonode and adds it to the application menu of the current user.

folder=$(cd "$(dirname "$0")" && pwd) || exit 1

# The menu needs full paths, so the entry is written again on every start.
# That way it stays correct when the folder is moved.
add_to_menu() {
  case $folder in
    *[\"\\\`\$%]*) return ;; # characters with a special meaning in menu entries
  esac
  menu=${XDG_DATA_HOME:-$HOME/.local/share}/applications
  mkdir -p "$menu" &&
    cat > "$menu/protonode.desktop" <<ENTRY
[Desktop Entry]
Type=Application
Name=Protonode
Comment=Plan games and fictional worlds with nodes and connections
Exec=sh "$folder/start.sh"
Icon=$folder/app/icon.png
Terminal=false
Categories=Development;
StartupWMClass=protonode
ENTRY
}
add_to_menu

# Some distributions do not allow the Chromium sandbox for apps that are not installed.
# Protonode would not start there. It only shows its own content, so it can run without.
if unshare -Ur true 2> /dev/null; then
  exec "$folder/app/protonode" "$@"
else
  exec "$folder/app/protonode" --no-sandbox "$@"
fi
