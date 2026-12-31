#!/bin/bash
# For one trial only: puts the pictures into the log, because nothing else of a run can be fetched from everywhere.
for picture in pictures/*.jpg; do
  [ -f "$picture" ] || continue
  base64 < "$picture" | tr -d '\r\n' | fold -w 4000 | sed "s#^#PIC $(basename "$picture") #"
  echo
done
exit 0
