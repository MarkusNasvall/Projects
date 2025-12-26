<template>
  <nav class="navbar navbar-expand-md navbar-dark bg-dark">
    <button
      class="navbar-toggler mx-2 mb-2"
      type="button"
      data-bs-toggle="collapse"
      data-bs-target="#navbarNav"
    >
      <span class="navbar-toggler-icon"></span>
    </button>
    <div id="navbarNav" class="collapse navbar-collapse mx-2">
      <ul class="navbar-nav">
        <li v-if="(authenticated && userType ==='admin')" class="nav-item">
          <a class="nav-link" href="#" @click="redirect('/admin')">Admin</a>
        </li>
        <li v-if="(authenticated && userType === null)" class="nav-item">
          <a class="nav-link" href="#" @click="redirect('/student')">Student</a>
        </li>
        <li v-if="!authenticated" class="nav-item">
          <a class="nav-link" href="#" @click="redirect('/login')">Login</a>
        </li>
        <li v-if="authenticated" class="nav-item">
          <a class="nav-link" href="#" @click.prevent="logout()">Log out</a>
        </li>
        <li  class="nav-item">
          <a class="nav-link" href="#" @click="redirect('/register')">Register</a>
        </li>
        <li class="nav-item">
          <a class="nav-link" href="#" @click="redirect('/times')">Times</a>
        </li>
      </ul>
    </div>
  </nav>
  <section class="container-fluid py-4">
    <router-view />
  </section>
</template>

<script>
// @ is an alias to /src
import "bootstrap";

export default {
  name: "App",
  components: {},
  data: () => ({
  }),
  computed: {
    authenticated() {
      return this.$store.getters.isAuthenticated;
    },
    userType(){
      return this.$store.getters.getUserType;
    },
  },
  created() {
    const { commit } = this.$store;
    const { push } = this.$router;

    fetch("/api/users/me")
      .then((res) => res.json())
      .then(({ authenticated,usertype,username}) => {
          commit("setAuthenticated", authenticated);
          commit("setUserType",usertype);
          commit("setUsername",username);
          if(authenticated && usertype === "admin"){
            push("/admin");
          }else if(authenticated && usertype === null){
            push("/student");
          }else if(authenticated === false){
            push("/login");
          }
        })
        .catch(console.error);
  },
  methods: {
    redirect(target) {
      this.$router.push(target);
    },

    async logout(){
      await fetch("/api/admin/logout", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "include"  //send cookies to backend.
      });
      this.$store.commit("setAuthenticated", false);
      this.$store.commit("setUsername", "");
      this.$router.push("/login");
    }
  },
};
</script>

<style>
@import url("bootstrap/dist/css/bootstrap.css");

html,
body {
  /* https://designs.ai/colors */
  background-color: #a7d7c5;
}
</style>