/** Images may come from Supabase Storage or any pasted URL */
export default {
  images: { remotePatterns: [{ protocol: 'https', hostname: '**' }] },
};
