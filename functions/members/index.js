
const encoder = new TextEncoder();

async function sign(value, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(value)
  );

  return Array.from(new Uint8Array(signature))
    .map(byte => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function onRequestGet({ request, env }) {
  const cookies = request.headers.get("Cookie") || "";

  const session = cookies
    .split(";")
    .map(cookie => cookie.trim())
    .find(cookie => cookie.startsWith("ntc_session="));

  if (!session || !env.MEMBERS_SESSION_SECRET) {
    return Response.redirect(
      new URL("/team-login.html", request.url),
      302
    );
  }

  const token = session.substring("ntc_session=".length);
  const match = /^member:(\d+):([0-9a-f]{64})$/.exec(token);

  if (!match) {
    return Response.redirect(
      new URL("/team-login.html", request.url),
      302
    );
  }

  const expires = Number(match[1]);
  const suppliedSignature = match[2];
  const expectedSignature = await sign(
    `member:${expires}`,
    env.MEMBERS_SESSION_SECRET
  );

  if (
    expires <= Math.floor(Date.now() / 1000) ||
    suppliedSignature !== expectedSignature
  ) {
    return Response.redirect(
      new URL("/team-login.html", request.url),
      302
    );
  }

  return new Response(
    `<!doctype html>
    <html lang="en">
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>Member Resources | Nor’easters Track Club</title>
      <link rel="stylesheet" href="/assets/style.css">
    </head>
    <body>
      <header class="header">
        <div class="wrap nav">

<a class="brand" href="/index.html">
  <img src="/assets/noreasters_raincloud_only.jpg"
       alt="Nor’easters cloud"
       class="header-logo">
  <span>NOR’EASTERS TRACK CLUB</span>
</a>

          <nav class="links">
            <a href="/index.html">Home</a>
            <a href="/about.html">About Us</a>
            <a href="/roster.html">Roster</a>
            <a href="/team-login.html" aria-current="page">Members</a>
            <a href="/contact.html">Contact</a>
          </nav>
        </div>
      </header>
      <main>
        <section class="wrap section narrow">
          <h1>Member Resources</h1>
          <div class="member-panel">
            <h2>Welcome, Nor’easters!</h2>

<p>Team information and resources for Nor’easters members.</p>

<h2>Team Handbook</h2>
<p>
  <a href="https://docs.google.com/document/d/1b7s_mF5pr6_ImntqI3fLiJD3YvJ9lI0u7BlBj2PEtqc/edit?usp=sharing"
     target="_blank" rel="noopener noreferrer">
    View Team Handbook
  </a>
</p>

<h2>Membership Waiver</h2>
<p>
  <a href="https://docs.google.com/forms/d/e/1FAIpQLSdOmMPp34YXTnrn4fGoSqe0zth5PTv6g6OAhCN2Bplf4YRAwQ/viewform?usp=sharing"
     target="_blank" rel="noopener noreferrer">
    Complete Membership Waiver
  </a>
</p>

<h2>Upcoming Races &amp; Events</h2>
<p>Team calendar coming soon.</p>


<h2>Team Store</h2>
<p>
  <a href="https://therunhouse.com/collections/noreasters-track-club"
     target="_blank" rel="noopener noreferrer">
    Shop the Team Store
  </a>
</p>


          </div>
        </section>
      </main>
      <footer>
        <div class="wrap footer">
          <span>Nor’easters Track Club · Greater Boston</span>

<a href="https://www.instagram.com/noreasterstrackclub/" aria-label="Follow Nor’easters on Instagram">
  <svg xmlns="http://www.w3.org/2000/svg"
       width="24" height="24" viewBox="0 0 24 24"
       fill="none" stroke="currentColor"
       stroke-width="2" stroke-linecap="round"
       stroke-linejoin="round"
       style="vertical-align:middle;">
    <rect x="2" y="2" width="20" height="20" rx="5"/>
    <circle cx="12" cy="12" r="4"/>
    <circle cx="18" cy="6" r="1" fill="currentColor" stroke="none"/>
  </svg>
</a>

        </div>
      </footer>
    </body>
    </html>`,
    {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "private, no-store"
      }
    }
  );
}
