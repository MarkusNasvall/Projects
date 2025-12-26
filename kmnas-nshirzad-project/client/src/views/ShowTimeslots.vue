<template>
  <div class="container mt-4">
    <h1 class="title-1 text-center font-italic">Bokningslistor</h1>

    <hr />
    <div v-if="loading" class="text-muted">Laddar tider…</div>
    <div v-else>
      <div v-for="list in bookingLists" :key="list.id" class="mb-5">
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
            <strong>{{ slot.status }}</strong> | Booked by: {{ slot.booked_by  }}| Unbooked by: {{ slot.unbooked_by }} | Examinationstyp:  {{ list.exam_type }}
            </div>
            <div>
            <button
                v-if="slot.status === 'free'"
                type="button"
                class="btn btn-primary btn-sm"
                @click="reserveSlot(slot.id)"
                :disabled="!list.isBookingActive" >
              Boka
            </button>
            <button
                v-if="slot.status === 'booked'"
                type="button"
                class="btn btn-danger btn-sm"
                @click="cancelBooking(slot.id)"
                :disabled="list.isCancellationPastDeadline" >
                Avboka
            </button>
            </div>
          </li>
          <li v-if="list.timeslots.length === 0" class="list-group-item">
            Inga bokningstider skapade ännu.
          </li>
        </ul>
        <hr/>
      </div>
    </div>
  </div>
</template>


<script>
import io from "socket.io-client";

export default {
  name: "ShowTimeslotsView",
  data() {
    return {
      bookingLists: [],
      loading: true,
      socket: io(),
    };
  },
  methods: {
    async fetchAllBookingLists() {
      try {
        const response = await fetch("/api/timeslots/fetchAllBookingLists", {
          credentials: "include",
        });
        if (!response.ok) {
          throw new Error("Kunde inte hämta bokningslistor!");
        }
        const lists = await response.json();
        this.bookingLists = lists;
        console.log("Frontend: Booking lists fetched successfully from backend.");

      } catch (error) {
        console.error("Frontend: Kunde inte hämta bokningslistor:", error);
      }finally{
        this.loading = false;
      }
    },

    async reserveSlot(slotId) {
      try {
        const resp = await fetch(`/api/timeslots/reserve/${slotId}`, {
          method: "POST",
          credentials: "include",
        });
        if (!resp.ok) {
          const body = await resp.json();
          alert("Kunde ej reservera tid: " + body.message);
          return;
        }
        this.fetchAllBookingLists();
        this.$router.push({ path: "/booking", query: { id: slotId } });
      } catch (err) {
        console.error("Fel vid reserveSlot:", err);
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
        // After a successful cancel, refetch lists to update status
        this.fetchAllBookingLists();
        this.$router.push("/times");
      }catch(err){
        console.error("Fel vid avbokning:", err);
      }
    },

    handleSocketUpdates() {
      // Your existing events
      this.socket.on("editedtimeslotUpdated", this.fetchAllBookingLists);
      this.socket.on("timeslotCreated", this.fetchAllBookingLists);
      this.socket.on("timeslotDeleted", this.fetchAllBookingLists);
      this.socket.on("timeslotReserved", this.fetchAllBookingLists);
      this.socket.on("timeslotUnreserved", this.fetchAllBookingLists);
      this.socket.on("timeslotBooked", this.fetchAllBookingLists);
      this.socket.on("cancelledTimeslot", this.fetchAllBookingLists);
      this.socket.on("timeBasedStatusChanged", () => {
        console.log("Frontend: Received 'timeBasedStatusChanged' from backend. Refetching lists.");
        this.fetchAllBookingLists();
      });
    },

    removeSocketListeners() {
      // Your existing event removals
      this.socket.off("editedtimeslotUpdated", this.fetchAllBookingLists);
      this.socket.off("timeslotCreated", this.fetchAllBookingLists);
      this.socket.off("timeslotDeleted", this.fetchAllBookingLists);
      this.socket.off("timeslotReserved", this.fetchAllBookingLists);
      this.socket.off("timeslotUnreserved", this.fetchAllBookingLists);
      this.socket.off("timeslotBooked", this.fetchAllBookingLists);
      this.socket.off("cancelledTimeslot", this.fetchAllBookingLists);
      this.socket.off("timeBasedStatusChanged", this.fetchAllBookingLists);
    },
  },
  mounted() {
    this.fetchAllBookingLists(); // Initial fetch
    this.handleSocketUpdates();
  },
  beforeUnmount() {
    this.removeSocketListeners();
  },
};
</script>
