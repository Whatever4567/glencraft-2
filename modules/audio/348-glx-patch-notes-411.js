
window.PATCH_NOTES = [{"v": "v1.2.411", "d": "2027-01-01", "notes": ["Music: all five area tracks are replaced with new 80s, 90s and early 2000s music featuring analog synths and bigger melodic lifts.", "Zombies: new 3D Clyde Shopping Centre acoustics, voices matched to zombie models, distinct weapon sounds and music for different mall areas.", "New crisp sound details follow flickering lights, reloads, barricades, footsteps and Survival environments.", "Updated audio replaces existing files and removes 150 unused voice variants."]}].concat(window.PATCH_NOTES || []);
(function () {
  function keepLatestNotesFirst() {
    var notes = window.PATCH_NOTES;
    if (!Array.isArray(notes) || GAME_VERSION !== '1.2.411') return;
    var index = notes.findIndex(function (n) { return n && n.v === "v1.2.411"; });
    if (index > 0) notes.unshift(notes.splice(index, 1)[0]);
  }
  setTimeout(keepLatestNotesFirst, 2600);
  document.addEventListener("click", keepLatestNotesFirst, true);
})();
