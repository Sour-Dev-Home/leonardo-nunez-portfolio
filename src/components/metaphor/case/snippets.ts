import { AT_PINNED } from "./data";

// The one code excerpt on the Metaphor case study, shortened from metaphor-accessibility origin/main at a46f296 (read
// with `git show`). "Shortened" means: the part left out is marked with a "// ..." note; nothing else is changed or
// added, apart from taking out the common indent.

/** src/Metaphor.Core/HookPlanner.cs, lines 113-137 (Decide): the build check, then the exactly-once match. */
export const EXACTLY_ONCE = {
  file: "src/Metaphor.Core/HookPlanner.cs",
  href: `${AT_PINNED}src/Metaphor.Core/HookPlanner.cs#L113-L137`,
  code: `if (!hook.GameBuilds.Contains(runningBuild))
{
    return new(hook.Name, null, $"not checked on game build {runningBuild[..Math.Min(8, runningBuild.Length)]}");
}
// ... (left out: the checks for a signature missing from the file and for a scan that couldn't read everything)

var rvas = new Dictionary<string, long>();
foreach (var name in Needs(hook))
{
    var matches = found.Matches.GetValueOrDefault(name) ?? [];
    if (matches.Count != 1)
    {
        return new(hook.Name, null, matches.Count == 0
            ? $"signature {name} matched nowhere"
            : $"signature {name} matched {matches.Count} times");
    }
    rvas[name] = matches[0];
}`,
};
