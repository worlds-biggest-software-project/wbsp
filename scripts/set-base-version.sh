#!/bin/bash
#
#	Change the base that our application builds upon.
#
. $(dirname $0)/PATHS.inc.sh

# We can't change the base if the app is running, so check that first.
PID=$(lsof -t -i :$TARGET_PORT)
if [ -n "$PID" ]; then
  echo "App is running (PID: $PID)"
  echo "Please stop the app before changing the base version."
  exit
else
  echo "App is stopped"
fi

# If the target directory exists, we need to move it out of the way so we can create a new one based on the new base version.
if [ -d "$TARGET" ]; then

  # Before we start, check that all our changes in the target are saved in the layer.
  echo "*****************************************************************************"
  echo "Checking that the layer definition is up to date with the target directory..."
  echo "*****************************************************************************"
  if ! ./update_layer_and_verify.sh; then
    echo "The layer definition has a problem. Please run verify_layer.sh and rectify the problems."
    exit 1
  fi

  # Backup the existing target directory before we remove it, just in case we need to refer back to it.
  TARGET_BACKUP=${ROOT}/target.backup_$(date +%Y-%m-%d.%H-%M-%S).tar
  echo $TARGET_BACKUP
  tar cvf "$TARGET_BACKUP" .

  echo "*****************************************************************************"
  echo "Backup of existing target directory created at: $TARGET_BACKUP"
  echo "*****************************************************************************"
  echo ""
  echo ""

  echo "*****************************************************************************"
  echo "Removing existing target directory..."
  echo "*****************************************************************************"
  (
    cd "$BASE"
    git worktree remove --force "$TARGET"
    git branch -D ${TARGET_BRANCH_NAME}
  )

  echo ""
  echo ""
  echo "*****************************************************************************"
  echo "Creating new target directory based on the current base version..."
  echo "*****************************************************************************"
else
  # The target directory doesn't exist, so we can just create a new one based on the new base version.
  echo "*****************************************************************************"
  echo "No target directory found. Creating a new one based on the current base."
  echo "*****************************************************************************"
fi


if [ -d "${LAYER}" ]; then
  # Commit the changes in layer definition, just to be sure we have a record of the state of the layer before we change the base version.
  echo "*****************************************************************************"
  echo "Committing the current state of the layer definition..."
  echo "*****************************************************************************"
  (
    cd "${LAYER}"
    git add .
    git commit -m "Update layer definition"
  )
fi

# If the target branch exists, delete it so we can create a new one based on the new base version.
(
  cd "${BASE}"
  echo AA
  echo git show-ref --verify refs/heads/"$TARGET_BRANCH_NAME"
  git show-ref --verify refs/heads/"$TARGET_BRANCH_NAME"
  echo $?
  echo BB
  if git show-ref --verify --quiet refs/heads/"$TARGET_BRANCH_NAME"; then
    git branch -D "$TARGET_BRANCH_NAME"
    echo "Deleted branch: $TARGET_BRANCH_NAME"
  fi
)

# Now create the new target directory based on the current base version.
(
  cd "$BASE"
  git worktree add "${TARGET}" -b "$TARGET_BRANCH_NAME"
)

# Check the target directory was created successfully.
if [ ! -d "${TARGET}" ]; then
  echo "Error: target directory was not created successfully: ${TARGET}" >&2
  exit 1
fi

cd "${TARGET}"
#ln -s ../base/node_modules node_modules
echo 'node_modules/' >> .gitignore
rm -f package-lock.json
rm -f yarn.lock

# Apply the layer to the new target directory.
echo "*****************************************************************************"
echo "Applying the layer to the new target directory..."
echo "*****************************************************************************"
${SCRIPTS}/wbsp.sh apply-layer "${TARGET}"


echo "*****************************************************************************"
echo "New target directory created based on the current base version and layer applied."
echo "*****************************************************************************"
(
  cd "${TARGET}"
  npm install

  #ZZZZ
  DATABASE_URL="mysql://root:@localhost:3306/wbsp-test1" npx prisma generate
)

echo "*****************************************************************************"
echo "You can now run the app using: npm start (from the target directory)"
echo "*****************************************************************************"
exit 0