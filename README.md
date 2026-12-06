# Study Planner

A React board for organizing coursework into To Do, In Progress, and Done.
Developed from the ITEC 3020 assignment supplied by Ahmed Musa.

## Run

Open `index.html` in a browser with internet access. React 18.3.1 loads from
cdnjs. For consistent storage, serve the folder with
`python3 -m http.server 8000` and open http://localhost:8000.

## Features

- Add a task with an optional description.
- Edit titles with Enter to save and Escape to cancel.
- Move cards using drag-and-drop or the keyboard-accessible status dropdown.
- Delete tasks and retain changes after reload using localStorage.
- Show a warning when saving is unavailable.
- Validate stored records so malformed entries and duplicate IDs cannot crash the board.

## Design

App owns the task array. TaskForm creates tasks, TaskColumn groups them by status,
and TaskCard handles editing and movement. Functional state updates avoid lost
updates when React batches events. An empty saved array stays empty on reload.
Starter tasks appear when storage is absent or cannot be parsed.

The board stores data on this device and browser. Clearing browser data removes it.
Concurrent tabs use last-write-wins storage. There is no server synchronization.

## Verification

Run `node tests.cjs` to check malformed records, duplicate IDs, an empty board,
and blocked storage. In the live board check create, edit, delete, move, reload,
and the narrow mobile layout before publishing changes.

## GitHub Pages

Upload this folder's contents into a repository and publish its main branch root
in Pages settings. Keep index.html at the repository root.

## Interview preparation

Explain React state versus localStorage. Follow a task from the form to state,
persistence, and its column. Explain why a missing storage key and a saved empty
array need different handling.
