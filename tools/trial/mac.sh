#!/bin/bash
# For one trial only: what people see on a Mac that has downloaded the app.
sw_vers; uname -m; spctl --status
sudo spctl --global-enable || sudo spctl --master-enable
spctl --status
mkdir -p pictures "$HOME/Downloads"
dmg=$(find "$1" -name '*.dmg' | head -1)
stamp() { xattr -w com.apple.quarantine "0083;$(printf %x "$(date +%s)");Safari;$(uuidgen)" "$1"; }
cp "$dmg" "$HOME/Downloads/Zero1-Play-Mac.dmg"
stamp "$HOME/Downloads/Zero1-Play-Mac.dmg"
open "$HOME/Downloads/Zero1-Play-Mac.dmg"; sleep 15
screencapture -x -t jpg pictures/m1-disk.jpg
ls -d /Volumes/*
rm -rf "/Applications/Zero1 Play.app"
ditto "$(ls -d /Volumes/Zero1* | head -1)/Zero1 Play.app" "/Applications/Zero1 Play.app"
xattr -l "/Applications/Zero1 Play.app"
stamp "/Applications/Zero1 Play.app"
codesign -dv --verbose=4 "/Applications/Zero1 Play.app" 2>&1 | head -12
spctl --assess --type execute -vvv "/Applications/Zero1 Play.app"
open "/Applications/Zero1 Play.app"; sleep 12
screencapture -x -t jpg pictures/m2-first-message.jpg
ask() { perl -e 'alarm 20; exec @ARGV' osascript -e "$1"; }
ask 'tell application "System Events" to get name of every process whose visible is true'
for process in CoreServicesUIAgent UserNotificationCenter; do
  ask "tell application \"System Events\" to tell process \"$process\" to get value of every static text of window 1"
  ask "tell application \"System Events\" to tell process \"$process\" to get name of every button of window 1"
  ask "tell application \"System Events\" to tell process \"$process\" to click button \"Done\" of window 1"
done
sleep 2
open "x-apple.systempreferences:com.apple.settings.PrivacySecurity.extension?Security"; sleep 12
screencapture -x -t jpg pictures/m3-settings.jpg
for picture in pictures/*.jpg; do sips -Z 1500 -s formatOptions 60 "$picture" > /dev/null; done
exit 0
