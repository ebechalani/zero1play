#!/bin/bash
# For one trial only: what people see on a Mac that has downloaded the app.
sw_vers -productVersion
sudo spctl --global-enable 2> /dev/null; spctl --status
mkdir -p pictures "$HOME/Downloads"
dmg=$(find "$1" -name '*.dmg' | head -1)
stamp() { xattr -w com.apple.quarantine "0083;$(printf %x "$(date +%s)");Safari;$(uuidgen)" "$1"; }
photograph() { screencapture -x -t jpg "pictures/$1.jpg"; echo "$1"; }
ask() { perl -e 'alarm 15; exec @ARGV' osascript -e "$1" 2>&1; }
cp "$dmg" "$HOME/Downloads/Zero1-Play-Mac.dmg"
stamp "$HOME/Downloads/Zero1-Play-Mac.dmg"
hdiutil attach "$HOME/Downloads/Zero1-Play-Mac.dmg" -nobrowse -mountpoint /Volumes/zero1 > /dev/null
rm -rf "/Applications/Zero1 Play.app"
ditto "/Volumes/zero1/Zero1 Play.app" "/Applications/Zero1 Play.app"
hdiutil detach /Volumes/zero1 > /dev/null
stamp "/Applications/Zero1 Play.app"
# It only returns when somebody has answered.
open "/Applications/Zero1 Play.app" &
sleep 15
photograph m2-first-message
ask 'tell application "System Events" to get name of every process whose background only is false'
for process in CoreServicesUIAgent UserNotificationCenter; do
  echo "- $process"
  ask "tell application \"System Events\" to tell process \"$process\" to get value of every static text of window 1"
  ask "tell application \"System Events\" to tell process \"$process\" to get name of every button of window 1"
  ask "tell application \"System Events\" to tell process \"$process\" to click button \"Done\" of window 1"
done
sleep 3
photograph m3-after-done
open "x-apple.systempreferences:com.apple.settings.PrivacySecurity.extension?Security" &
sleep 15
photograph m4-settings
ask 'tell application "System Events" to tell process "System Settings" to get entire contents of window 1' | tr ',' '\n' | grep -i 'button\|text' | grep -i 'open\|block\|zero1' | head
exit 0
