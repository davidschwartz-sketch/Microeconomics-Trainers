# -*- coding: utf-8 -*-
"""Add a back button to the step-through trainers.

The trainers were written over months and share an architecture without
sharing names: the step index is stepIndex, sIndex or sIdx depending on the
file. Only those names are parameterized here. Everything else is generic,
because the restore works by SNAPSHOT rather than by re-running each file's
own feedback rendering: when a step settles, the rendered state of the
options, the feedback and the diagram is stored, and coming back puts that
state straight back on screen. Buttons restored from stored markup carry no
click handlers, so a revisited step is inert by construction.

The rule that matters: a step is scored the first time it settles and never
again. Going back is a way to see where you went wrong, not a way to earn the
mark.
"""
from __future__ import print_function
import io, os, re, sys

REPO = '/home/user/Microeconomics-Trainers'
NAMES = {   # file -> (problem index var, step index var)
    'problemIndex': ('problemIndex', 'stepIndex'),
    'pIndex': ('pIndex', 'sIndex'),
    'pIdx': ('pIdx', 'sIdx'),
}

CSS = """
  /* --- Back a step ------------------------------------------------- */
  #backBtn{
    background:var(--surface); color:var(--ink-soft);
    border:1px solid var(--border); border-radius:10px;
    padding:10px 16px; font-size:14px; font-weight:600; cursor:pointer;
    font-family:inherit; margin-right:auto;
  }
  #backBtn:hover:not(:disabled){border-color:var(--accent); color:var(--ink);}
  #backBtn:disabled{opacity:.45; cursor:default;}
  #backNote{
    margin:10px 0 0; font-size:13px; font-style:italic; color:var(--ink-soft);
  }
  #backNote:empty{margin:0;}
"""

SCRIPT = """
<script>
/* ===================== Back a step =====================================
   A step is scored the first time it settles and never again. Going back
   re-displays what was answered, with the options locked: it shows you where
   you went wrong, it does not let you earn the mark a second time.

   The restore works by snapshot. When a step settles -- which is exactly when
   the Next button becomes available -- the rendered options, feedback and
   diagram are stored, and coming back puts them back. Buttons rebuilt from
   stored markup have no click handlers, so a revisited step cannot be
   answered at all; the guard in handleAnswer is a second lock behind that.
   ====================================================================== */
(function(){
  if(typeof loadStep !== 'function' || typeof __HANDLER__ !== 'function') return;
  var $ = function(id){ return document.getElementById(id); };
  var PANES = ['optionsWrap', 'feedback', 'graphWrap', 'graphPanel', 'graphNote', 'tableWrap'];
  var NOTE = 'Looking back at a step you have already answered \\u2014 the score for it is settled.';
  var seen = Object.create(null);

  function probId(){
    try { var p = currentProblem(); return (p && (p.id || p.title)) || 'p'; }
    catch(e){ return 'p'; }
  }
  function key(){ return probId() + '|' + __STEP__; }

  function snapshot(){
    var s = {};
    PANES.forEach(function(id){
      var el = $(id);
      if(el) s[id] = { html: el.innerHTML, cls: el.className };
    });
    return s;
  }
  function apply(s){
    PANES.forEach(function(id){
      var el = $(id);
      if(el && s[id]){ el.innerHTML = s[id].html; el.className = s[id].cls; }
    });
    var opts = $('optionsWrap');
    if(opts) [].forEach.call(opts.querySelectorAll('button'), function(b){ b.disabled = true; });
    if($('nextBtn')) $('nextBtn').disabled = false;
    if($('reshuffleBtn')) $('reshuffleBtn').disabled = true;
  }

  /* --- the controls ---------------------------------------------------- */
  var next = $('nextBtn');
  if(!next || !next.parentNode) return;
  var bar = next.parentNode;
  var back = document.createElement('button');
  back.type = 'button'; back.id = 'backBtn';
  back.innerHTML = '&larr; Back a step';
  bar.insertBefore(back, bar.firstChild);
  var note = document.createElement('p');
  note.id = 'backNote';
  bar.parentNode.insertBefore(note, bar);

  /* --- scoring happens once per step, ever ----------------------------- */
  var _handle = __HANDLER__;
  __HANDLER__ = function(){
    if(seen[key()]) return;                     /* settled: never scored twice */
    var out = _handle.apply(this, arguments);
    var nb = $('nextBtn');
    if(nb && !nb.disabled && !seen[key()]) seen[key()] = snapshot();
    return out;
  };

  /* --- a revisited step comes back exactly as it was -------------------- */
  var _load = loadStep;
  loadStep = function(){
    var out = _load.apply(this, arguments);
    var k = key();
    if(seen[k]){ apply(seen[k]); note.textContent = NOTE; }
    else { note.textContent = ''; }
    back.disabled = (__PROB__ === 0 && __STEP__ === 0);
    return out;
  };

  back.addEventListener('click', function(){
    if(__STEP__ > 0){ __STEP__ = __STEP__ - 1; loadStep(); }
    else if(__PROB__ > 0){
      __PROB__ = __PROB__ - 1;
      if(typeof loadProblem === 'function') loadProblem();
      var p = currentProblem();
      __STEP__ = (p && p.steps ? p.steps.length : 1) - 1;
      loadStep();
    }
  });

  /* A restart -- a reshuffle, a mode switch, "start again" -- deals a fresh
     run, and the record of what has been answered has to go with it. Without
     this a second run restores the first run's answers onto it, locking steps
     that have not been attempted. */
  ['init', 'startRun', 'applyMode', 'applyDifficulty'].forEach(function(fn){
    if(typeof window[fn] === 'function'){
      var orig = window[fn];
      window[fn] = function(){ seen = Object.create(null); return orig.apply(this, arguments); };
    } else if(typeof eval('typeof ' + fn) === 'function'){
      /* declared with `function f(){}` inside a script: reassignable by name */
      eval(fn + ' = (function(o){ return function(){ seen = Object.create(null); ' +
           'return o.apply(this, arguments); }; })(' + fn + ')');
    }
  });

  /* the first step of the run has nowhere to go back to */
  back.disabled = true;
})();
</script>
"""


def detect(src):
    for pv, (prob, step) in NAMES.items():
        if re.search(r'\b%s\b' % prob, src) and re.search(r'\b%s\b' % step, src):
            return prob, step
    return None, None


def patch(path):
    src = io.open(path, encoding='utf-8').read()
    name = os.path.basename(path)
    if 'id="backBtn"' in src:
        return name, 'already has one'
    prob, step = detect(src)
    if not prob:
        return name, 'SKIPPED: no recognizable step/problem index'
    if '</body>' not in src:
        return name, 'SKIPPED: no </body>'
    handler = 'handleAnswer' if re.search(r'^function handleAnswer\b', src, re.M) else (
              'choose' if re.search(r'^function choose\b', src, re.M) else None)
    if not handler:
        return name, 'SKIPPED: no recognizable answer handler'
    body = (SCRIPT.replace('__STEP__', step).replace('__PROB__', prob)
                  .replace('__HANDLER__', handler))
    out = src.replace('</body>', body + '\n</body>')
    # the style goes at the end of the first <style> block
    i = out.find('</style>')
    if i < 0:
        return name, 'SKIPPED: no <style>'
    out = out[:i] + CSS + out[i:]
    io.open(path, 'w', encoding='utf-8').write(out)
    return name, 'patched (%s / %s / %s)' % (prob, step, handler)


if __name__ == '__main__':
    targets = sys.argv[1:]
    if not targets:
        targets = sorted(
            os.path.join(REPO, f) for f in os.listdir(REPO)
            if f.endswith('.html') and f not in ('index.html', 'shift-or-slide.html',
                                                 'unit4-regulating-a-monopoly.html')
            and 'function loadStep' in io.open(os.path.join(REPO, f), encoding='utf-8').read())
    for t in targets:
        n, msg = patch(t)
        print('  %-42s %s' % (n, msg))
