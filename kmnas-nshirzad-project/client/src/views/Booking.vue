<template>
  <div class="container mt-4">
    <h2>Bekräfta din bokning</h2>

    <div v-if="loading" class="text-muted">Laddar tidsinformationen…</div>
    <div v-else>
      <p><strong>Tid:</strong> {{ slot.time }}</p>
      <p><strong>Assistent:</strong> {{ slot.assistant_name }}</p>

      <form @submit.prevent="confirmBooking">
        <div class="col-md-4">
        <label class="form-label">Gruppnumber:</label>
        <input
            v-model.number="confirmBookingForm.groupNumber"
            type="number"
            class="form-control"
            required
            min ="1"
            max ="20"
        />
        </div>

        <div class="col-md-4">
        <label class="form-label">Välj studentmedlem:</label>
        <select v-model="confirmBookingForm.selectedStudent" class="form-select" required>
            <option disabled value="">Välj student</option>
            <option v-for="student in availableStudents" :key="student.id" :value="student.id">
            {{ student.name }}
            </option>
        </select>
        </div>

        <div v-if="msg" class="alert alert-danger">{{ msg }}</div>
        <button type="submit" class="btn btn-success">Boka</button>
        <button type="button" class="btn btn-secondary ms-2" @click="cancelBooking">
          Ångra bokning
        </button>
      </form>
    </div>
  </div>
</template>

<script>
export default {
  name: "BookingView",
  data() {
    return {
      slot: {},
      msg: "",
      loading: true,
      autoRedirectTimer: null,
      confirmBookingForm: {
      groupNumber: 1,
      selectedStudent: ''
      },
      availableStudents: [],
    };
  },
  computed: {
  },
  async created() {
    const slotId = Number(this.$route.query.id);
    if (!slotId) {
      this.$router.push("/times");
      return;
    }

    try {
      // GET the the selected timeslot.
      const resp = await fetch(`/api/timeslots/${slotId}`, {
        credentials: "include",
      });
      if (!resp.ok) {
        throw new Error("Kunde inte hämta tid");
      }
      this.slot = await resp.json();

      // GET all available students.
      const studentRes = await fetch("/api/student/getAllStudents",{
        credentials: "include",
      });
      if (!studentRes.ok) throw new Error("Kunde inte hämta studenter");
      this.availableStudents = await studentRes.json();

    } catch (err) {
      console.error("Fel vid hämtning av slot:", err);
      this.$router.push("/times");
      return;
    } finally {
      this.loading = false;
    }

    // Starta 10-sekunders timer för automatisk avreservation + omdirigering
    this.autoRedirectTimer = setTimeout(() => {
      this.autoCancel();
    }, 10000);
  },
  beforeUnmount() {
    if (this.autoRedirectTimer) {
      clearTimeout(this.autoRedirectTimer);
    }
  },
  methods: {
    async confirmBooking() {
      try {
        const resp = await fetch(`/api/timeslots/${this.slot.id}/book`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            groupNumber: this.confirmBookingForm.groupNumber,
            selectedStudent: this.confirmBookingForm.selectedStudent,
          }),
        });
        if (!resp.ok) {
          const body = await resp.json();
          this.msg = body.message || "Kunde inte boka tiden.";
          return;
        }
        // Lyckad bokning → navigera tillbaka
        this.$router.push("/student");
      } catch (err) {
        console.error("Fel vid bokning:", err);
        this.msg = "Nätverksfel vid bokning.";
      }
    },
    async cancelBooking() {
      await this.unreserveAndRedirect();
    },
    async autoCancel() {
      await this.unreserveAndRedirect();
    },
    async unreserveAndRedirect() {
      try {
        await fetch(`/api/timeslots/${this.slot.id}/unreserve`, {
          method: "POST",
          credentials: "include",
        });
      } catch (err) {
        console.error("Fel vid avreservation:", err);
      } finally {
        this.$router.push("/times");
      }
    },
  },
};
</script>
