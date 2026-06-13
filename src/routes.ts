// src/routes.ts
//
// Route configuration (config-based routing). Each entry maps a URL to a route
// MODULE file. Keep this map readable — it's the table of contents of the app.
//
//   index()  → "/"            (the default child)
//   route()  → a path + module
//   layout() → a PATHLESS wrapper whose module renders <Outlet/> for children
//              (here it also runs auth middleware — see protected-layout.tsx)

import {
  type RouteConfig,
  index,
  layout,
  route,
} from "@react-router/dev/routes";

export default [
  index("./routes/home.tsx"),
  route("about", "./routes/about.tsx"),
  route("login", "./routes/login.tsx"),

  // Everything inside this layout requires authentication (clientMiddleware).
  layout("./routes/layouts/protected-layout.tsx", [
    route("users", "./routes/users/users.tsx"),
    route("users/:id", "./routes/users/users.$id.tsx"),
    route("orders", "./routes/orders/orders.tsx"),

    // PREFIX layout: adds the `/settings` segment AND a shared layout.
    //   index → "/settings" (profile), route → "/settings/security".
    route("settings", "./routes/settings/settings-layout.tsx", [
      index("./routes/settings/profile.tsx"),
      route("security", "./routes/settings/security.tsx"),
    ]),

    // Nested PATHLESS layout: admin section, guarded by an ADDITIONAL role middleware.
    layout("./routes/layouts/admin-layout.tsx", [
      route("admin/settings", "./routes/admin/settings.tsx"),
    ]),
  ]),
] satisfies RouteConfig;
