function createGroup(weight = "20", reps = "10") {
  return {
    weight: String(weight),
    reps: String(reps)
  };
}

function createWorkoutForm() {
  return {
    name: "",
    minutes: "12",
    calories: "120",
    groups: [createGroup()]
  };
}

function mapWorkoutForView(workout) {
  const groups = workout.groups || [];
  const firstGroup = groups[0] || { weight: 0, reps: 0 };
  return {
    ...workout,
    groupCount: groups.length,
    groupSummary: groups.length ? `${firstGroup.weight}kg x ${firstGroup.reps}次` : "未设置分组",
    statusText: workout.done ? "已完成" : "待完成"
  };
}

Page({
  data: {
    currentDate: "",
    dateText: "",
    workouts: [],
    summary: {},
    showModal: false,
    showDetailModal: false,
    showDatePicker: false,
    editingId: null,
    activeWorkout: null,
    form: createWorkoutForm()
  },

  onShow() {
    const app = getApp();
    if (!this.data.currentDate) {
      this.setData({
        currentDate: app.formatDateKey()
      });
    }
    this.refreshPage();
  },

  refreshPage() {
    const app = getApp();
    const currentDate = this.data.currentDate || app.formatDateKey();
    const workouts = app.getEntries("workoutsByDate", currentDate).map((workout) => mapWorkoutForView(workout));
    const activeWorkout = this.data.activeWorkout
      ? workouts.find((item) => item.id === this.data.activeWorkout.id) || null
      : null;

    this.setData({
      currentDate,
      dateText: currentDate === app.formatDateKey() ? "点击切换日期 · 今天" : "点击切换日期",
      workouts,
      summary: app.getSummary(currentDate),
      activeWorkout
    });
  },

  openDatePicker() {
    this.setData({
      showDatePicker: true
    });
  },

  closeDatePicker() {
    this.setData({
      showDatePicker: false
    });
  },

  handleDateConfirm(event) {
    this.setData({
      currentDate: event.detail.value,
      showDatePicker: false,
      showDetailModal: false
    });
    this.refreshPage();
  },

  openCreateModal() {
    this.setData({
      showModal: true,
      showDetailModal: false,
      editingId: null,
      form: createWorkoutForm()
    });
  },

  openWorkoutDetail(event) {
    const id = Number(event.currentTarget.dataset.id);
    const target = this.data.workouts.find((workout) => workout.id === id);
    if (!target) return;
    this.setData({
      activeWorkout: target,
      showDetailModal: true
    });
  },

  closeDetailModal() {
    this.setData({
      showDetailModal: false,
      activeWorkout: null
    });
  },

  openEditModal(event) {
    const id = Number(event.currentTarget.dataset.id);
    const target = this.data.workouts.find((workout) => workout.id === id);
    if (!target) return;
    this.setData({
      showModal: true,
      showDetailModal: false,
      editingId: id,
      form: {
        name: target.name,
        minutes: String(target.minutes),
        calories: String(target.calories || 0),
        groups: (target.groups || []).map((group) => createGroup(group.weight, group.reps))
      }
    });
  },

  editFromDetail() {
    if (!this.data.activeWorkout) return;
    this.openEditModal({
      currentTarget: {
        dataset: {
          id: this.data.activeWorkout.id
        }
      }
    });
  },

  closeModal() {
    this.setData({
      showModal: false,
      editingId: null,
      form: createWorkoutForm()
    });
  },

  handleInputChange(event) {
    const field = event.currentTarget.dataset.field;
    const value = event.detail.value;
    this.setData({
      form: {
        ...this.data.form,
        [field]: value
      }
    });
  },

  handleGroupInput(event) {
    const index = Number(event.currentTarget.dataset.index);
    const field = event.currentTarget.dataset.field;
    const value = event.detail.value;
    const groups = this.data.form.groups.map((group, groupIndex) => (
      groupIndex === index
        ? { ...group, [field]: value }
        : group
    ));

    this.setData({
      form: {
        ...this.data.form,
        groups
      }
    });
  },

  addGroup() {
    const groups = [...this.data.form.groups];
    const lastGroup = groups[groups.length - 1] || createGroup();
    groups.push(createGroup(lastGroup.weight, lastGroup.reps));
    this.setData({
      form: {
        ...this.data.form,
        groups
      }
    });
  },

  removeGroup(event) {
    const index = Number(event.currentTarget.dataset.index);
    const groups = this.data.form.groups.filter((_, groupIndex) => groupIndex !== index);
    if (!groups.length) {
      wx.showToast({
        title: "至少保留 1 组",
        icon: "none"
      });
      return;
    }

    this.setData({
      form: {
        ...this.data.form,
        groups
      }
    });
  },

  copyPrevGroup(event) {
    const index = Number(event.currentTarget.dataset.index);
    if (index <= 0) {
      wx.showToast({
        title: "第一组无需复制",
        icon: "none"
      });
      return;
    }

    const groups = [...this.data.form.groups];
    groups[index] = {
      ...groups[index - 1]
    };

    this.setData({
      form: {
        ...this.data.form,
        groups
      }
    });
  },

  buildWorkoutPayload(form, previous = {}) {
    const groups = (form.groups || []).map((group, index) => {
      const weight = Number(group.weight);
      const reps = Number(group.reps);
      if (!(weight > 0)) {
        throw new Error(`第 ${index + 1} 组重量需大于 0`);
      }
      if (!(reps > 0)) {
        throw new Error(`第 ${index + 1} 组次数需大于 0`);
      }
      return {
        weight,
        reps
      };
    });

    const firstGroup = groups[0];
    return {
      ...previous,
      name: form.name.trim(),
      groups,
      sets: groups.length,
      reps: `${firstGroup.reps}次`,
      weight: `${firstGroup.weight}kg`,
      minutes: Number(form.minutes) || 0,
      calories: Number(form.calories) || 0
    };
  },

  saveWorkout() {
    const app = getApp();
    const currentDate = this.data.currentDate;
    const entries = app.getEntries("workoutsByDate", currentDate);
    const form = this.data.form;

    if (!form.name.trim()) {
      wx.showToast({
        title: "请输入动作名称",
        icon: "none"
      });
      return;
    }

    try {
      if (this.data.editingId) {
        const index = entries.findIndex((workout) => workout.id === this.data.editingId);
        if (index === -1) return;
        entries[index] = this.buildWorkoutPayload(form, entries[index]);
      } else {
        entries.unshift({
          id: Date.now(),
          done: false,
          ...this.buildWorkoutPayload(form)
        });
      }
    } catch (error) {
      wx.showToast({
        title: error.message,
        icon: "none"
      });
      return;
    }

    app.saveEntries("workoutsByDate", currentDate, entries);
    this.closeModal();
    this.refreshPage();
    wx.showToast({
      title: "已保存",
      icon: "success"
    });
  },

  toggleWorkout(event) {
    const id = Number(event.currentTarget.dataset.id);
    const app = getApp();
    const entries = app.getEntries("workoutsByDate", this.data.currentDate);
    const target = entries.find((workout) => workout.id === id);
    if (!target) return;
    target.done = !target.done;
    app.saveEntries("workoutsByDate", this.data.currentDate, entries);
    this.refreshPage();
  },

  deleteWorkout(event) {
    const id = Number(event.currentTarget.dataset.id);
    wx.showModal({
      title: "删除训练",
      content: "确认删除这条训练记录吗？",
      success: (res) => {
        if (!res.confirm) return;
        const app = getApp();
        const entries = app.getEntries("workoutsByDate", this.data.currentDate).filter((item) => item.id !== id);
        app.saveEntries("workoutsByDate", this.data.currentDate, entries);
        if (this.data.editingId === id) {
          this.closeModal();
        }
        if (this.data.activeWorkout && this.data.activeWorkout.id === id) {
          this.closeDetailModal();
        }
        this.refreshPage();
      }
    });
  }
});
