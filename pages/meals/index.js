function createMealForm() {
  return {
    type: "早餐",
    time: "07:30",
    name: "",
    calories: "450",
    carbs: "50",
    protein: "35",
    fat: "12"
  };
}

Page({
  data: {
    currentDate: "",
    dateText: "",
    meals: [],
    summary: {},
    showModal: false,
    showDatePicker: false,
    editingId: null,
    mealTypes: ["早餐", "午餐", "晚餐", "加餐"],
    mealTypeIndex: 0,
    form: createMealForm()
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
    const meals = app.getEntries("mealsByDate", currentDate).sort((a, b) => a.time.localeCompare(b.time));
    this.setData({
      currentDate,
      dateText: currentDate === app.formatDateKey() ? "点击切换日期 · 今天" : "点击切换日期",
      meals,
      summary: app.getSummary(currentDate)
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
      showDatePicker: false
    });
    this.refreshPage();
  },

  openCreateModal() {
    this.setData({
      showModal: true,
      editingId: null,
      mealTypeIndex: 0,
      form: createMealForm()
    });
  },

  openEditModal(event) {
    const id = Number(event.currentTarget.dataset.id);
    const target = this.data.meals.find((meal) => meal.id === id);
    if (!target) return;
    const typeIndex = this.data.mealTypes.findIndex((type) => type === target.type);
    this.setData({
      showModal: true,
      editingId: id,
      mealTypeIndex: typeIndex >= 0 ? typeIndex : 0,
      form: {
        type: target.type,
        time: target.time,
        name: target.name,
        calories: String(target.calories),
        carbs: String(target.carbs),
        protein: String(target.protein),
        fat: String(target.fat)
      }
    });
  },

  closeModal() {
    this.setData({
      showModal: false,
      editingId: null,
      mealTypeIndex: 0,
      form: createMealForm()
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

  handleMealTypeChange(event) {
    const index = Number(event.detail.value);
    this.setData({
      mealTypeIndex: index,
      form: {
        ...this.data.form,
        type: this.data.mealTypes[index]
      }
    });
  },

  saveMeal() {
    const app = getApp();
    const currentDate = this.data.currentDate;
    const entries = app.getEntries("mealsByDate", currentDate);
    const form = this.data.form;

    if (!form.name.trim()) {
      wx.showToast({
        title: "请输入食物内容",
        icon: "none"
      });
      return;
    }

    if (this.data.editingId) {
      const index = entries.findIndex((meal) => meal.id === this.data.editingId);
      if (index === -1) return;
      entries[index] = {
        ...entries[index],
        type: form.type,
        time: form.time || "00:00",
        name: form.name,
        calories: Number(form.calories) || 0,
        carbs: Number(form.carbs) || 0,
        protein: Number(form.protein) || 0,
        fat: Number(form.fat) || 0
      };
    } else {
      entries.push({
        id: Date.now(),
        type: form.type,
        time: form.time || "00:00",
        name: form.name,
        calories: Number(form.calories) || 0,
        carbs: Number(form.carbs) || 0,
        protein: Number(form.protein) || 0,
        fat: Number(form.fat) || 0
      });
    }

    app.saveEntries("mealsByDate", currentDate, entries);
    this.closeModal();
    this.refreshPage();
    wx.showToast({
      title: "已保存",
      icon: "success"
    });
  },

  deleteMeal(event) {
    const id = Number(event.currentTarget.dataset.id);
    wx.showModal({
      title: "删除餐次",
      content: "确认删除这条饮食记录吗？",
      success: (res) => {
        if (!res.confirm) return;
        const app = getApp();
        const entries = app.getEntries("mealsByDate", this.data.currentDate).filter((item) => item.id !== id);
        app.saveEntries("mealsByDate", this.data.currentDate, entries);
        if (this.data.editingId === id) {
          this.closeModal();
        }
        this.refreshPage();
      }
    });
  }
});
