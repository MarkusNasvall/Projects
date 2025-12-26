<template>
  <div class="container mt-4">
    <div class="d-flex justify-content-between align-items-center">
      <h2>Välkommen, Admin: {{ username }}</h2>
    </div>

    <hr />
    <h3>Skapa ny bokningslista</h3>
    <form @submit.prevent="createBookingList" class="mb-4">
      <div class="row g-3">
        <div class="col-md-4">
          <label class="form-label">Namn/nummer:</label>
          <input v-model="bookingListForm.name" class="form-control" required />
        </div>

        <div class="col-md-4">
          <label class="form-label">Datum (för bokningstider):</label>
          <input v-model="bookingListForm.date" type="date" class="form-control" required />
        </div>

        <div class="col-md-4">
          <label class="form-label">Plats:</label>
          <input v-model="bookingListForm.location" class="form-control" required />
        </div>

        <div class="col-md-4">
          <label class="form-label">Starttid:</label>
          <input v-model="bookingListForm.startTime" type="time" class="form-control" required />
        </div>

        <div class="col-md-4">
          <label class="form-label">Sluttid:</label>
          <input v-model="bookingListForm.endTime" type="time" class="form-control" required />
        </div>

        <div class="col-md-4">
          <label class="form-label">Duration (minuter):</label>
          <input v-model.number="bookingListForm.duration" type="number" class="form-control" required min="1" />
        </div>

        <div class="col-md-6">
          <label class="form-label">Bokningsbar från:</label>
          <input v-model="bookingListForm.bookingStart" type="time" class="form-control" required />
        </div>

        <div class="col-md-6">
          <label class="form-label">Bokningsbar till:</label>
          <input v-model="bookingListForm.bookingEnd" type="time" class="form-control" required />
        </div>

        <div class="col-md-6">
          <label class="form-label">Synlig från:</label>
          <input v-model="bookingListForm.visibleStart" type="time" class="form-control" required />
        </div>

        <div class="col-md-6">
          <label class="form-label">Synlig till:</label>
          <input v-model="bookingListForm.visibleEnd" type="time" class="form-control" required />
        </div>

        <div class="col-md-6">
          <label class="form-label">Avbokning möjlig till:</label>
          <input v-model="bookingListForm.cancelDeadline" type="time" class="form-control" required />
        </div>

        <div class="col-md-4">
          <label class="form-label">Examinationstyp:</label>
          <select v-model="bookingListForm.examType" class="form-select" required>
            <option disabled value="">Välj examinationstyp</option>
            <option>Muntlig redovisning</option>
            <option>Skriftlig tentamen</option>
          </select>
        </div>

        <div class="col-12">
          <button type="submit" class="btn btn-success">Skapa bokningslista</button>
        </div>
      </div>
    </form>

    <hr /> 
    <!-- Admins bookningslistor -->
    <h3>Dina bokningslistor</h3>
    <div v-for="list in adminBookingLists" :key="list.id" class="mb-5">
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
          <div v-if="editingId === slot.id">
            <input type="time" v-model="editedTime" class="form-control" style="max-width: 200px; display: inline-block;"/>
            <input type="text" v-model="editedLocation" placeholder="Ange plats ..." class="form-control" style="max-width: 200px; display: inline-block;"
            />
          </div>
         
          <div v-else>
            {{ slot.time }} | Plats: {{ slot.location || list.location }} | Status:
            <strong>{{ slot.status }}</strong> | Booked by: {{ slot.booked_by  }} | Unbooked by: {{ slot.unbooked_by }}  | Examinationstyp:  {{ list.exam_type }}
            </div>
          <div>
            <template v-if="editingId === slot.id">
              <button type="button" class="btn btn-success btn-sm me-2" @click="saveEdited(list.id, slot.id)">Spara</button>
              <button type="button" class="btn btn-secondary btn-sm" @click="cancelEdit">Avbryt</button>
            </template>
            <template v-else>
              <button type="button" class="btn btn-primary btn-sm me-2" @click="startEdit(slot)">Redigera</button>
              <button type="button" class="btn btn-danger btn-sm" @click="removeTime(list.id, slot.id)">Ta bort</button>
            </template>
          </div>
        </li>

        <li v-if="list.timeslots.length === 0" class="list-group-item">
          Inga bokningstider skapade ännu.
        </li>
      </ul>

      <!-- Lägg till tid för denna lista -->
      <form @submit.prevent="addTime(list.id,list.location)">
        <div class="mb-3">
          <label for="newTimes" class="form-label">Ny bokningstid:</label>
          <input
            id="newTimes"
            v-model="newTimes[list.id]"
            type="time"
            class="form-control"
            required
          />
        </div>
        <button type="submit" class="btn btn-success">
          Lägg till bokningstid
        </button>
        <div v-if="msg" class="alert alert-danger">{{ msg }}</div>
      </form>
    </div>
  </div>
</template>


<script>
import io from "socket.io-client";

export default {
  name: "AdminView",
  data() {
  return {
      newTimes: {},
      adminBookingLists: [], // Lokalt bookningslista med timeslotslista för tider som hämtas från servern
      msg: "",
      editingId: null,
      editedTime: "",
      editedLocation: "",
      socket: io(),
      bookingListForm: {
        name: "",
        date: "",
        location: "",
        startTime: "",
        endTime: "",
        duration: 15,
        bookingStart: "",
        bookingEnd: "",
        visibleStart: "",
        visibleEnd: "",
        cancelDeadline: "",
        examType: "",
      },
    };
  },
  computed: {
    username() {
      return this.$store.state.username || "Assistent";
    },
  },
  methods: {

    // GET REQUEST Hämta alla bokningslistor med deras associerade tider.
    async fetchAdminBookingLists() {
      try {
        // GET REQUEST 
        const response = await fetch("/api/admin/getBookingLists", {
          credentials: "include"
        });
        if (!response.ok) {
          throw new Error("Kunde inte hämta dina bokningslistor!");
        }
        const lists = await response.json();
        this.adminBookingLists = lists;
        this.msg = ""; // Rensa eventuella felmeddelanden

        // Rensa newTimes
        this.newTimes = {};
        for (const list of lists) {
          this.newTimes[list.id] = "";
        }

      } catch (error) {
        console.error("Kunde inte hämta bokningslistor:", error);
      }
    },

    // POST REQUEST För att lägga till en nyvald tid i tillhörande bokningslistan.
    async addTime(bookinglistID,location) {
      const timeValue = (this.newTimes[bookinglistID] || "").trim();
      if (!timeValue) {
        this.msg = "Ingen tid vald!";
        return;
      }
      try {
        const response = await fetch("/api/admin/addTimeToBookinglist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ time: timeValue,bookinglistID,location}),
          credentials: "include" 
        });
        const newSlot = await response.json();
        if (!response.ok) {
          this.msg = newSlot.message;
          this.newTimes[bookinglistID] = "";
          throw new Error("Kunde inte skapa ny tidslucka");
        }
        // lägg ny timeslot i rätt lista
        const list = this.adminBookingLists.find(l => l.id === bookingListID);
        console.log(list);
        if (list) {
          list.timeslots.push(newSlot);
        }
        this.newTimes[bookinglistID] = "";
        this.msg = "";        
      } catch (err) {
        console.error("Fel vid skapande av timeslot:", err);
      }
    },

    async removeTime(bookinglistID,slotId) {
      try {
        const response = await fetch(`/api/admin/removeTimeFromBookinglist/${slotId}`, {
          method: "DELETE",
          credentials: "include" 
        });
        if (!response.ok) {
          throw new Error("Kunde inte ta bort tidslucka");
        }
         // Hitta rätt bokningslista och ta bort tidsluckan därifrån
        const list = this.adminBookingLists.find(list => list.id === bookinglistID);
        if (list) {
          list.timeslots = list.timeslots.filter(slot => slot.id !== slotId);
        }
      } catch (err) {
        console.error("Fel vid borttagning av timeslot:", err);
      }
    },

    
    startEdit(slot) {
      this.editingId = slot.id;
      this.editedTime = slot.time;
    },

    cancelEdit() {
      this.editingId = null;
      this.editedTime = "";
    },

    async saveEdited(bookinglistID,slotId) {
      if (!this.editedTime || !/^\d{2}:\d{2}$/.test(this.editedTime)) {
        this.msg="Ogiltig tid!";
        return;
      }

      try {
        const response = await fetch(`/api/admin/editTimeslot/${slotId}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            time: this.editedTime,
            location: this.editedLocation,
            listID: bookinglistID,
          }),
        });

        if (!response.ok) {
          const error = await response.json();
          this.msg = error.message || "Kunde inte uppdatera tidsluckan!";
          return;
        }
        const updatedSlot = await response.json();

        //Uppdatera korrekt lista med bookinglistID
        const list = this.adminBookingLists.find(list => list.id === bookinglistID);
        if (list) {
          const index = list.timeslots.findIndex(slot => slot.id === slotId);
          if (index !== -1) {
            list.timeslots[index] = updatedSlot;
          }
        }

        this.cancelEdit();
        this.msg ="";
      } catch (err) {
        console.error("Fel vid uppdatering:", err);
        this.msg = "Något gick fel vid uppdatering.";
      }
    },

    async createBookingList() {
      try {
        const response = await fetch("/api/admin/createBookinglist", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          credentials: "include", // viktig för sessions/cookies
          body: JSON.stringify(this.bookingListForm)
        });

        const result = await response.json();

        if (!response.ok) {
          // Visar felmeddelande om t.ex. validering misslyckas
          this.msg = result.message || "Kunde inte skapa bokningslista.";
          return;
        }

        // Bokningslistan skapades, uppdatera UI
        //...result.bookinglist — The spread operator ... takes all properties inside result.bookinglist and copies them as individual key-value pairs into the new object being created.
        this.adminBookingLists.push({
          ...result.bookinglist,
          timeslots: result.timeslots || []
        });
        this.msg = ""; // Rensa eventuella felmeddelanden

        // Töm formuläret
        this.bookingListForm = {
          name: "",
          date: "",
          location: "",
          startTime: "",
          endTime: "",
          duration: 15,
          bookingStart: "",
          bookingEnd: "",
          visibleStart: "",
          visibleEnd: "",
          cancelDeadline: "",
          examType: "",
        };

      } catch (error) {
        console.error("Fel vid skapande av bokningslista:", error);
        this.msg = "Något gick fel. Försök igen.";
      }
    },
  },
  mounted() {
    this.fetchAdminBookingLists();

    // listen to editedtimeslotUpdated and call fetchMyTimeslots() when it is emited by server. 
    this.socket.on("editedtimeslotUpdated", () => {
      this.fetchAdminBookingLists();
    });
    this.socket.on("timeslotCreated", () => {
      this.fetchAdminBookingLists();
    });
    this.socket.on("timeslotDeleted", () => {
      this.fetchAdminBookingLists();
    });
    this.socket.on("timeslotReserved", () => {
      this.fetchAdminBookingLists();
    });
    this.socket.on("timeslotUnreserved", () => {
      this.fetchAdminBookingLists();
    });
    this.socket.on("timeslotBooked", () => {
      this.fetchAdminBookingLists();
    });
    this.socket.on("timeBasedStatusChanged", () => {
        console.log("Frontend: Received 'timeBasedStatusChanged' from backend. Refetching lists.");
        this.fetchAllBookingLists();
      });
  },
  beforeUnmount() {
     this.socket.off("editedtimeslotUpdated", () => {
      this.fetchAdminBookingLists();
    });
    this.socket.off("timeslotCreated", () => {
      this.fetchAdminBookingLists();
    });
    this.socket.off("timeslotDeleted", () => {
      this.fetchAdminBookingLists();
    });
    this.socket.off("timeslotReserved", () => {
      this.fetchAdminBookingLists();
    });
    this.socket.off("timeslotUnreserved", () => {
      this.fetchAdminBookingLists();
    });
    this.socket.off("timeslotBooked", () => {
      this.fetchAdminBookingLists();
    });
    this.socket.off("timeBasedStatusChanged", () => {
      this.fetchAdminBookingLists();
    });
  },
};
</script>
