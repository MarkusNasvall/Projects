<template>
  <div class="row">
    <div class="col"></div>
    <form class="col" @submit.prevent="register()">
      <h4 class="title-1 text-center font-italic">
        Create a new student account
      </h4>
      <div v-if="msg" class="alert alert-danger">{{ msg }}</div>
      <div class="form-group">
        <label for="username">Username:</label>
        <input
          id="username"
          v-model="username"
          type="text"
          class="form-control"
          placeholder="enter username"
          required
        />
      </div>
      <p />
      <div class="form-group">
        <label for="password">Password:</label>
        <input
          id="password"
          v-model="password"
          type="password"
          class="form-control"
          placeholder="enter password"
          required
        />
      </div>
      <p />
      <div class="form-group">
        <label for="confirmPassword">Confirm Password:</label>
        <input
          id="confirmPassword"
          v-model="confirmPassword"
          type="password"
          class="form-control"
          placeholder="enter password again"
          required
        />
      </div>
      <button type="submit" class="btn btn-dark mt-4 float-end">Register</button>
    </form>
    <div class="col"></div>
  </div>
</template>

<script>
export default {
  name: "RegisterView",
  data() {
    return {
      username: "",
      password: "",
      confirmPassword: "",
      msg: "",
    };
  },
  methods: {
    
    register() {

      const { commit } = this.$store;
      const { push } = this.$router;

        // Validera användarnamnet och lösordet.
        // Minst 3 tecken långt, innehåller minst en bokstav och en siffra.
        const registerRegex = /^(?=.*[A-Za-z])(?=.*\d).{3,}$/;
        if (!registerRegex.test(this.username) || !registerRegex.test(this.password) || !registerRegex.test(this.confirmPassword)) {
            this.msg = "Användarnamnet och lösenordet måste vara minst 3 tecken långt samt innehålla minst en bokstav och en siffra.";
            return;
        }

        if (this.password !== this.confirmPassword) {
            this.msg = "Passwords do not match!";
            return;
        }

        fetch("/api/register", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({ username: this.username, password: this.password, confirm: this.confirmPassword}),
        }) 
        .then(async (res) => {
            const data = await res.json();
            if (!res.ok) {
            this.msg = data.message;
            return { authenticated: false }; // Returnera något för att fortsätta kedjan
            }
            this.msg ="";
            return data;
        })
        .then(({ authenticated,usertype,username}) => {
          commit("setAuthenticated", authenticated);
          commit("setUserType",usertype);
          if(authenticated && usertype === null){
            commit("setUsername",username);
            push("/student");
          }else if(authenticated === false){
            push("/login");
          }
        })  
        .catch((error) => {
            console.error(error);
            this.msg = "Registration failed";
        });
        this.msg="";
    },

  },
};
</script>
