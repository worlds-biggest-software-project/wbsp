# Rules for WBSP

## Rules for the target directory

These rules MUST be followed while making any changes to directory `target`.

1. Only allow a file to be changed if it has the tag @wbsp-override at the top of the file.

2. If this tag is in a comment it is still applicable.

3. NEVER commit changes to git in the target directory.

## Rules for the layer directory

1. Never make changes to the files in the layer directory.

2. Changes to this directory may ONLY be made by the commands in bin.

## Rules for the verify directory

1. NEVER commit changes to git in the verify directory.
