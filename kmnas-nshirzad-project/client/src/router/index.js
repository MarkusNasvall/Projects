// client/src/router/index.js

import { createRouter, createWebHistory } from "vue-router";
import store from "../store";

// Importera vyerna
import Login from "../views/Login.vue";
import Admin from "../views/Admin.vue";
import ShowTimeslots from "../views/ShowTimeslots.vue";
import Booking from "../views/Booking.vue";
import Register from "../views/Register.vue";
import Student from "../views/Student.vue";

const routes = [
  {
    path: "/",
    redirect: "/login",
  },
  {
    path: "/register",
    component: Register,
  },
  {
    path: "/login",
    component: Login,
  },
  {
    path: "/student",
    component: Student,
  },
  {
    path: "/admin",
    component: Admin,
  },
  {
    path: "/times",
    component: ShowTimeslots,
  },
  {
    path: "/booking",
    component: Booking,
  },
  // Om ingen route matchar, omdirigera till /times
  {
    path: "/:catchAll(.*)",
    redirect: "/times",
  },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

// Setup authentication guard. Alltså, Guard för skyddade rutter
router.beforeEach((to, from, next) => {
  if (store.state.authenticated || to.path === "/login" || to.path === "/register") {
    next();
  } else {
    console.info("Unauthenticated user. Redirecting to login page.");
    next("/login");
  }
});

export default router;
