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
Exec=sh "$folder/start.sh" %f
Icon=$folder/app/icon.png
Terminal=false
Categories=Development;
StartupWMClass=protonode
MimeType=application/x-protonode;
ENTRY

  # Tells the desktop that Protonode opens files with the extension .protonode.
  types=${XDG_DATA_HOME:-$HOME/.local/share}/mime
  mkdir -p "$types/packages" &&
    cat > "$types/packages/protonode.xml" <<TYPE
<?xml version="1.0" encoding="UTF-8"?>
<mime-info xmlns="http://www.freedesktop.org/standards/shared-mime-info">
  <mime-type type="application/x-protonode">
    <comment>Protonode project</comment>
    <sub-class-of type="application/zip"/>
    <glob pattern="*.protonode"/>
  </mime-type>
</mime-info>
TYPE
  update-mime-database "$types" > /dev/null 2>&1
  update-desktop-database "$menu" > /dev/null 2>&1
}
add_to_menu

# Some distributions do not allow the Chromium sandbox for apps that are not installed.
# Protonode would not start there. It only shows its own content, so it can run without.
if unshare -Ur true 2> /dev/null; then
  exec "$folder/app/protonode" "$@"
else
  exec "$folder/app/protonode" --no-sandbox "$@"
fi
