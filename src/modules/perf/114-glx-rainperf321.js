
/* GLX-RAINPERF321 (v1.2.321): rain runs lighter on phones. Two older rain layers (the C70 world-space drops and the C164 line drops) are hidden by the newer rain but were still moved and uploaded every frame. That hidden work is now skipped. The rain looks exactly the same. Off: ?noRainPerf=1 or window.__noRainPerf = 1. */
(function () { try { if (/[?&]noRainPerf=1(?:&|$)/.test(location.search)) window.__noRainPerf = 1; } catch (_) {} })();
