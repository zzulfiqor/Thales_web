export function parseHandle(input) {
  let handle = input.trim();
  if (/^(?:https:\/\/)?(?:www\.)?threads\.(?:net|com)\//i.test(handle)) {
    try {
      const url = new URL(
        /^https:/i.test(handle) ? handle : "https://" + handle,
      );
      if (!/^\/@[a-z0-9_.]+\/?$/i.test(url.pathname)) return "";
      handle = url.pathname.slice(2).replace(/\/$/, "");
    } catch {
      return "";
    }
  } else {
    handle = handle.replace(/^@/, "");
  }
  return /^(?!\.)(?!.*\.\.)(?!.*\.$)[a-z0-9._]{1,30}$/i.test(handle)
    ? handle.toLowerCase()
    : "";
}

export function activeHandle(data) {
  return data.threads?.handle || "";
}
export const postHandle = (post) => post.handle || "";
export function accountDefaults(data) {
  return {
    name: data.name || "",
    handle: activeHandle(data),
    format: data.threads?.format || "Singkat",
  };
}
export function accountChanges(data, values) {
  const handle = parseHandle(values.handle);
  const name = values.name.trim();
  if (
    !handle ||
    !name ||
    name.length > 18 ||
    !["Singkat", "Pertanyaan", "Seri"].includes(values.format)
  )
    return null;
  const next = selectAccount(data, handle);
  return { ...next, name, threads: { ...next.threads, format: values.format } };
}

export function migrateAccounts(data) {
  const { clocks, ...threads } = data.threads || {};
  // Older workspaces started with a placeholder account.
  const legacy = !data.name && !threads.localVersion;
  const normalize = (h) => legacy && h === "ruangkos" ? "" : h ?? "";
  const handle = normalize(threads.handle);
  const drafts = data.drafts.map((d) => ({ ...d, handle: normalize(d.handle ?? handle) }));
  const posts = data.posts.map((p) => ({ ...p, handle: normalize(p.handle) }));
  const handles = [...new Set([
    handle,
    ...(threads.handles?.map(normalize) ?? [...posts, ...drafts].map(postHandle)),
  ])];
  return { ...data, drafts, posts, threads: { ...threads, handle, handles, localVersion: 1 } };
}

export function addAccounts(data, input) {
  const values = input
    .split(/[,;\n]+/)
    .map((v) => v.trim())
    .filter(Boolean);
  const invalid = values.find((v) => !parseHandle(v));
  if (invalid)
    return { error: "Periksa nama pengguna atau tautan ini — " + invalid };
  const handles = [
    ...new Set([...data.threads.handles, ...values.map(parseHandle)]),
  ];
  if (handles.length === data.threads.handles.length)
    return { error: "Semua akun ini sudah ada." };
  return { workspace: { ...data, threads: { ...data.threads, handles } } };
}

export function selectAccount(data, handle) {
  const { threads } = data;
  if (threads.handle === handle) return data;
  return {
    ...data,
    threads: {
      ...threads,
      handle,
      handles: [...new Set([...threads.handles, handle])],
    },
  };
}

export function accountView(workspace) {
  const mine = (item) => postHandle(item) === activeHandle(workspace);
  return {
    ...workspace,
    posts: workspace.posts.filter(mine),
    drafts: workspace.drafts.filter(mine),
  };
}

export function editAccount(workspace, action) {
  const handle = activeHandle(workspace);
  const other = (item) => postHandle(item) !== handle;
  const next =
    typeof action === "function" ? action(accountView(workspace)) : action;
  return {
    ...next,
    posts: [...next.posts, ...workspace.posts.filter(other)],
    drafts: [
      ...next.drafts.map((d) => ({ ...d, handle })),
      ...workspace.drafts.filter(other),
    ],
  };
}
