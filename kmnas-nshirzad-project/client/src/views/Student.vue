<template>
  <div class="container mt-4">
    <div class="d-flex justify-content-between align-items-center">
      <h1>Välkommen, Studenten: {{ username }}</h1>
    </div>
    <hr>
    <!-- Felmeddelande -->
    <div v-if="adminMessageFromSocket" class="alert alert-danger">{{ adminMessageFromSocket }}</div>
    <!-- Show message if no lists have timeslots -->
    <div v-if="bookingLists.every(list => list.timeslots.length === 0)">
    <ul class="list-group mb-3">
        <li class="list-group-item">
        Du har inga bokade tider. Gå till Times sida för att boka tider.
        </li>
    </ul>
    </div>

    <!-- Show booking lists only if not empty -->
    <div v-else>
    <div
        v-for="list in bookingLists.filter(l => l.timeslots && l.timeslots.length > 0)"
        :key="list.id"
        class="mb-5"
    >
        <h3>{{ list.name }}  |  {{ list.date }}  |  {{ list.location }} </h3>
        <h5>Bokningsbar från: {{list.booking_start }} | Bokningsbar till: {{list.booking_end}}</h5>
        <h5>Synlig från: {{list.visible_start}} | Synlig till: {{ list.visible_end}} </h5>
        <h5>Avbokningsbar till : {{list.cancel_deadline}}</h5>
        <ul class="list-group mb-3">
        <li
            v-for="slot in list.timeslots"
            :key="slot.id"
            class="list-group-item d-flex justify-content-between align-items-center"
        >   
            <div>
            {{ slot.time }} | Assistent: {{ slot.assistant_name }} | Plats: {{ slot.location || list.location }} | Status:
            <strong>{{ slot.status }}</strong> | Booked by: {{ slot.booked_by  }} | Examinationstyp:  {{ list.exam_type }}
            </div>
            <div>
            <button
                v-if="slot.status === 'booked'"
                type="button"
                class="btn btn-danger btn-sm"
                @click="cancelBooking(slot.id)"
                :disabled="list.isCancellationPastDeadline"
            >
                Avboka
            </button>
            </div>
        </li>
        </ul>
        <hr />
    </div>
    </div>

    <!-- Andra än grupp medlemmar ska inte kunna avboka deras tider från times förutom admin som kan avboka via sin sida. -->
    
     <div v-if="groupInfo && groupInfo.groupnummer" class="mt-4">
      <h4>Vald gruppnummer: {{ groupInfo.groupnummer }}</h4>
      <h5>Gruppmedlemmar:</h5>
      <ul class="list-group">
        <li
          v-for="member in groupInfo.members"
          :key="member.id"
          class="list-group-item"
        >
          {{ member.name }}
        </li>
      </ul>
    </div>

    
  </div>
</template>



<script>
import io from "socket.io-client";

export default {
  name: "StudentView",
  data() {
    return {
        bookingLists: [], // Lokalt bookningslista med timeslotslista för tider som hämtas från servern
        socket: io(),
        groupInfo: null,
        adminMessageFromSocket: null,
    };
  },
  computed: {
    username() {
      return this.$store.state.username;
    },
  },
  methods: {
    // GET REQUEST Hämta alla bokningslistor med deras associerade tider.
    async fetchStundetsBookingLists() {
      try {
        const response = await fetch("/api/student/fetchStudentsBookingLists", {
          credentials: "include"
        });
        if (!response.ok) {
          throw new Error("Kunde inte hämta bokningslistor!");
        }
        const lists = await response.json();
        this.bookingLists = lists;

        const resGroupInfo = await fetch("/api/student/fetchGroupInfo",{
            credentials: "include",
        });
        if(!resGroupInfo.ok){
            throw new Error("Kunde inte hämta gruppinformation!");
        }
        this.groupInfo = await resGroupInfo.json();

      } catch (error) {
        console.error("Kunde inte hämta bokningslistor:", error);
      }finally{
        this.loading = false;
      }
    },

    async cancelBooking(slodId){
      try{
        const resp = await fetch(`/api/timeslots/cancelBooking/${slodId}`,{
          method: "PUT",
          credentials: "include",
        });
        if (!resp.ok){
          const body = await resp.json();
          alert(body.message);
          return;
        }
        this.fetchStundetsBookingLists(); 
        this.$router.push("/student");
      }catch(err){
        console.error("Fel vid avbokning:", err);
      }
    },

    handleSocketUpdates() {
        this.socket.on("editedtimeslotUpdated", () => {
        this.fetchStundetsBookingLists();
        });
        this.socket.on("timeslotCreated", () => {
        this.fetchStundetsBookingLists();
        });this.socket.on("timeslotReserved", () => {
        this.fetchStundetsBookingLists();
        });this.socket.on("timeslotUnreserved", () => {
        this.fetchStundetsBookingLists();
        });this.socket.on("timeslotBooked", () => {
        this.fetchStundetsBookingLists();
        });this.socket.on("cancelledTimeslot", () => {
        this.fetchStundetsBookingLists();
        });
        this.socket.on("timeslotDeleted", (data) => { 
            console.log("Timeslot deleted notification:", data.message);
            this.fetchStundetsBookingLists(); 
            this.adminMessageFromSocket = data.message;
            setTimeout(() => {
                this.adminMessageFromSocket = null;
            }, 5000); // Clear after 5 seconds
        });
        this.socket.on("timeBasedStatusChanged", () => {
        console.log("Frontend: Received 'timeBasedStatusChanged' from backend. Refetching lists.");
        this.fetchStundetsBookingLists();
      });
    },

    removeSocketListeners() {
        this.socket.off("editedtimeslotUpdated", () => {
        this.fetchStundetsBookingLists();
        });
        this.socket.off("timeslotDeleted", () => {
        this.fetchStundetsBookingLists();
        });
        this.socket.off("timeBasedStatusChanged", () => {
        this.fetchStundetsBookingLists();
        });
        this.socket.off("timeslotCreated", () => {
        this.fetchStundetsBookingLists();
        });this.socket.off("timeslotReserved", () => {
        this.fetchStundetsBookingLists();
        });this.socket.off("timeslotUnreserved", () => {
        this.fetchStundetsBookingLists();
        });this.socket.off("timeslotBooked", () => {
        this.fetchStundetsBookingLists();
        });this.socket.off("cancelledTimeslot", () => {
        this.fetchStundetsBookingLists();
        });
    },
  },
  mounted() {
    this.fetchStundetsBookingLists();
    this.handleSocketUpdates();
  },
  beforeUnmount() {
    this.removeSocketListeners();
  },
};
</script>
