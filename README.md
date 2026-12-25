# Promech Machine Tools website

One page of 3D sections on a persistent WebGL stage, with an enquiry backend and a dashboard.
React 19, Vite, GSAP + ScrollTrigger, Lenis, Three.js with React Three Fiber, Supabase.

## Run it

```bash
npm install
npm run dev      # local development
npm run build    # production files in dist/
```

Deploy `dist/` to Netlify or Vercel. Both rewrite rules are included, so shared links such as `/products/greases` work.

## Connect enquiries and the dashboard

Until this is done the form says plainly that nothing was sent, and offers WhatsApp or email with the details filled in.

1. Create a project at supabase.com.
2. Run `supabase/schema.sql` once in the SQL editor.
3. Create your user under Authentication > Users, then run the `insert into public.admins` line at the end of that file. Turn off public sign-ups.
4. Copy `.env.example` to `.env.local` and add the project URL and anon key. Add the same two variables on your host and rebuild.
5. For email alerts, set the secrets `RESEND_API_KEY` and `MAIL_FROM`, then run `supabase functions deploy notify-enquiry --no-verify-jwt`. The address is `companies.notify_email`.

The dashboard is at `/admin`.

## Replace a 3D model

Upload a `.glb` in the dashboard, or set `modelUrl` on the company or a product. Draco, Meshopt and KTX2 files are supported. Compress first:

```bash
npx @gltf-transform/cli optimize in.glb out.glb --compress meshopt --texture-compress ktx2
```

Parts move in the exploded view if their node has a custom property `explode: [x, y, z]`. If a file fails to load, the built-in model is shown.
The scroll story's cutaway and oil paths belong to the built-in spindle in `src/three/assemblies.js`.

## Where things are

| Path | What it holds |
| --- | --- |
| `src/data/companies/` | All content, in `promech.js` |
| `src/lib/stage.js` | The numbers GSAP animates and the 3D scene reads |
| `src/lib/poses.js` | Camera and model shots for each section and screen shape |
| `src/three/` | Scene, materials, assemblies, showroom models, model loader |
| `src/sections/` | One file per page section, with its timeline |
| `src/pages/admin/` | Dashboard |
| `supabase/` | Database, access policies, email function |

## Testing switches

`?quality=high|mid|low` forces a quality level. `?webgl=off` shows the static fallback. The intro plays once per browser; clear site data to see it again.

## To confirm before launch

- The WhatsApp number is the first phone number on the old site. Check that it is on WhatsApp.
- Founder names, vision, mission, specifications and brochures were not on the old site. Those fields are empty and hidden.
- The logo is a redrawn gear mark. Upload the original under Content > Logo file.
- Photographs are computer renders made for this site. Replace them with real ones at the same paths, or in the dashboard.
