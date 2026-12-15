/* ==========================================================================
   SELF-PACED COURSES: CLOUD SIGN-IN SETTINGS  (the only file you need to edit)
   --------------------------------------------------------------------------
   While url and key are empty, the self-paced courses work exactly as before:
   scores are saved only in each learner's own browser and there is no sign-in.

   After you create your free Supabase project (HOW-TO-ADD-TEACHING-CONTENT.md, section 33):
     url  = Project URL, e.g. 'https://abcdefghijklmnop.supabase.co'
     key  = the Publishable key (starts with sb_publishable_) or the legacy "anon public" key.
   Both are SAFE to publish: they are meant for web pages. The data is protected by the
   row-level security rules in supabase/setup.sql. NEVER paste the secret / service_role key here.
   ========================================================================== */
window.MOOC_CLOUD = {
  url: 'https://rerhwgfsdpafycgxtgdt.supabase.co',
  key: 'sb_publishable_GC2FwrVRAiHErT_hFQnjWw_MbEiCpP0',

  /* Which sign-in buttons to show. Turn google on only after the Google provider is set up in Supabase. */
  google: false,       /* change to true after step 6 of the guide (Google provider) */
  email: true          /* email + password (needs "Confirm email" switched off in Supabase, see the guide) */
};
