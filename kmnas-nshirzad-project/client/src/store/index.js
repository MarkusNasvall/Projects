// client/src/store/index.js

import { createStore } from "vuex";

export default createStore({
  state: {
    authenticated: false,
    username: "",
    userType: null,
    assistantId: null,
    timeslots: [],      // Alla publicerade tider (lediga, reserverade, bokade)
  },
  getters: {
    isAuthenticated(state) {
      return state.authenticated;
    },
    getUserType(state){
     return state.userType;
    },
    getUsername(state) {
      return state.username;
    },
    getAssistantId(state) {
      return state.assistantId;
    },
    getTimeslots(state) {
      return state.timeslots;
    },
  },
  mutations: {
    setAuthenticated(state, authenticated) {
      state.authenticated = authenticated;
    },
    setUserType(state,usertype){
      state.userType=usertype;
    },
    setUsername(state, username) {
      state.username = username;
    },
    setAssistantId(state, id) {
      state.assistantId = id;
    },
    setTimeslots(state, slots) {
      state.timeslots = slots;
    },
    addTimeslot(state, slot) {
      state.timeslots.push(slot);
    },
    updateTimeslot(state, updatedSlot) {
      const index = state.timeslots.findIndex((s) => s.id === updatedSlot.id);
      if (index !== -1) {
        state.timeslots.splice(index, 1, updatedSlot);
      }
    },
    removeTimeslot(state, slotId) {
      state.timeslots = state.timeslots.filter((s) => s.id !== slotId);
    },
    clearAuth(state) {
      state.authenticated = false;
      state.username = "";
      state.assistantId = null;
    },
  },
  actions: {
    // Hämta alla timeslots för public visning
    async fetchTimeslots({ commit }) {
      try {
        const resp = await fetch("/api/timeslots");
        if (!resp.ok) throw new Error("Kunde inte hämta tider");
        const slots = await resp.json();
        commit("setTimeslots", slots);
      } catch (err) {
        console.error("Fel vid fetchTimeslots:", err);
      }
    },
    // Logga ut: kalla servern och rensa store
    async logout({ commit }) {
      try {
        const resp = await fetch("/api/logout", { method: "POST" });
        if (resp.ok) {
          commit("clearAuth");
          commit("setTimeslots", []);
        }
      } catch (err) {
        console.error("Fel vid logout i store:", err);
      }
    },
  },
  modules: {},
});
