export const sampleHandle = "ruangkos";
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
  return data.threads?.handle || sampleHandle;
}
export const postHandle = (post) => post.handle || sampleHandle;
export function accountDefaults(data) {
  return {
    name: data.name || "Arka",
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
  return { ...data, name, threads: { handle, format: values.format } };
}
