<template>
  <div class="row">
    <div class="col"></div>
    <form class="col" @submit.prevent="authenticate()">
      <div class="mb-3">
        <label for="username" class="form-label h4">Username</label>
        <input
          id="username"
          v-model="username"
          type="text"
          class="form-control"
          placeholder="username..."
          required
        />
      </div>
      <div class="mb-3">
        <label for="password" class="form-label h4">Password</label>
        <input
          id="password"
          v-model="password"
          type="password"
          class="form-control"
          placeholder="password..."
          required
        />
      </div>
      <!-- Felmeddelande -->
      <div v-if="msg" class="alert alert-danger">{{ msg }}</div>
      <button type="submit" class="btn btn-dark mt-4 float-end">OK</button>
    </form>
    <div class="col"></div>
  </div>
</template>

<script>
export default {
  name: "LoginView",
  components:{},
  data() {
    return {
      username: "",
      password: "",
      usertype: "",
      msg: "",
    };
  },
  methods: {
    authenticate() {

      const { commit } = this.$store;
      const { push } = this.$router;

      // Validera användarnamnet:
      // Minst 3 tecken långt, innehåller minst en bokstav och en siffra.
      const loginRegex = /^(?=.*[A-Za-z])(?=.*\d).{3,}$/;
      if (!loginRegex.test(this.username) || !loginRegex.test(this.password)) {
        this.msg = "Användarnamnet och lösenordet måste vara minst 3 tecken långt samt innehålla minst en bokstav och en siffra.";
        return;
      }

      fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: this.username, password:this.password}),
      })
        .then(async (res) => {
          const data = await res.json();
          if (!res.ok) {
            this.msg = data.message || "Inloggning misslyckades.";
            return { authenticated: false }; // Returnera något för att fortsätta kedjan
            }
          this.msg = ""; // Rensa felmeddelandet
          return data;
        })
        .then(({ authenticated,usertype}) => {
          commit("setAuthenticated", authenticated);
          commit("setUsername",this.username);
          commit("setUserType",usertype);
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
  },
};
</script>