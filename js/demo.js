(function () {
  'use strict';
  const U = window.TrainingUtils;

  function create() {
    const data = window.TrainingDB.defaults();
    const today = U.localDate();
    const firstDay = U.dateAtNoon(today);
    const dayOfMonth = firstDay.getDate();
    firstDay.setDate(1);
    firstDay.setMonth(firstDay.getMonth() - 6);
    const monthEnd = new Date(firstDay.getFullYear(), firstDay.getMonth() + 1, 0).getDate();
    firstDay.setDate(Math.min(dayOfMonth, monthEnd));
    const first = U.localDate(firstDay);
    const createdAt = firstDay.toISOString();
    const weekdays = [0, 2, 4].map(offset => (U.dateAtNoon(today).getDay() + offset) % 7);
    const routines = [
      ['Грудь, плечи и трицепс', [
        ['bench', 'Жим штанги лёжа', ['Грудь', 'Трицепс'], 'Штанга', 55, 20, 6],
        ['incline', 'Жим гантелей на наклонной скамье', ['Грудь'], 'Гантели', 16, 8, 8],
        ['press', 'Жим гантелей сидя', ['Плечи', 'Трицепс'], 'Гантели', 12, 6, 8],
        ['raise', 'Махи гантелями в стороны', ['Плечи'], 'Гантели', 5, 3, 12],
        ['pushdown', 'Разгибание рук на блоке', ['Трицепс'], 'Блок', 15, 10, 10]
      ]],
      ['Спина и бицепс', [
        ['row', 'Тяга штанги в наклоне', ['Спина', 'Поясница'], 'Штанга', 42.5, 17.5, 8],
        ['pulldown', 'Тяга верхнего блока', ['Спина'], 'Блок', 40, 15, 8],
        ['cable-row', 'Горизонтальная тяга блока', ['Спина'], 'Блок', 35, 15, 10],
        ['face-pull', 'Тяга каната к лицу', ['Плечи', 'Трапеции'], 'Блок', 12.5, 7.5, 12],
        ['curl', 'Сгибание рук с гантелями', ['Бицепс', 'Предплечья'], 'Гантели', 8, 4, 10]
      ]],
      ['Ноги и пресс', [
        ['squat', 'Приседания со штангой', ['Квадрицепс', 'Ягодицы'], 'Штанга', 62.5, 25, 6],
        ['rdl', 'Румынская тяга', ['Бицепс бедра', 'Ягодицы'], 'Штанга', 50, 20, 8],
        ['leg-press', 'Жим ногами', ['Квадрицепс', 'Ягодицы'], 'Тренажёр', 85, 35, 10],
        ['calf', 'Подъёмы на носки в тренажёре', ['Икры'], 'Тренажёр', 25, 15, 12],
        ['crunch', 'Скручивания на полу', ['Пресс'], 'Собственный вес', 0, 0, 12]
      ]]
    ];
    const progression = new Map();
    const days = routines.map(([name, exercises], dayIndex) => ({
      id: 'demo-day-' + dayIndex, name, weekday: weekdays[dayIndex],
      items: exercises.map(([key, name, muscles, equipment, startingWeightKg, gain, repsMin], index) => {
        const id = 'demo-exercise-' + key;
        const step = equipment === 'Гантели' ? 1 : 2.5;
        const rest = index === 0 ? 150 : index < 3 ? 100 : 65;
        const exercise = { id, name, muscles, equipment, step, rest, note: '', archived: false, createdAt };
        data.exercises.push(exercise);
        progression.set(id, { exercise, gain });
        return { exerciseId: id, sets: 3, repsMin, repsMax: repsMin + 2, startingWeightKg, warmupSets: index === 0 ? 2 : 0 };
      })
    }));
    data.exercises.push({ id: 'demo-exercise-dips', name: 'Отжимания на брусьях', muscles: ['Грудь', 'Трицепс'],
      equipment: 'Собственный вес', step: 2.5, rest: 90, archived: true, note: 'Заменил жимом гантелей', createdAt });
    const program = { id: 'demo-program-split', name: 'Силовая программа на 3 дня', description: 'Постепенно добавляю повторы, затем повышаю вес.', days, createdAt };
    data.programs.push(program, {
      id: 'demo-program-short', name: 'Короткая тренировка на всё тело', description: 'На неделю, когда мало времени.', createdAt,
      days: [{ id: 'demo-day-short', name: 'Всё тело', weekday: null, items: days.map(day => day.items[0]) }]
    });
    data.blocks = [
      { id: 'demo-block-back', name: 'Спина после основной части', items: days[1].items.slice(2), note: 'Умеренный вес, без рывков', createdAt },
      { id: 'demo-block-legs', name: 'Ноги и пресс', items: days[2].items.slice(-2), note: 'На конец тренировки', createdAt }
    ];

    const workoutNotes = ['Последний подход жима дался тяжело.', 'Хорошо выспался, прибавил в двух упражнениях.',
      'Оставил запас, чтобы восстановиться к следующей тренировке.', 'Снимал технику на видео, держал паузу внизу.'];
    for (let date = first, elapsed = 0; date < today; date = U.addDays(date, 1), elapsed++) {
      const local = U.dateAtNoon(date);
      const dayIndex = weekdays.indexOf(local.getDay());
      const week = Math.floor(elapsed / 7);
      if (dayIndex < 0 || (week % 7 === 5 && dayIndex === 1)) continue;
      const day = days[dayIndex];
      const workoutId = 'demo-workout-' + date;
      local.setHours(dayIndex === 2 ? 11 : 18, (elapsed * 13) % 50, 0, 0);
      const start = local.getTime();
      const duration = (52 + (elapsed * 11) % 27) * 60000;
      const exercises = day.items.map((item, index) => {
        const { exercise, gain } = progression.get(item.exerciseId);
        const deload = week % 6 === 4 ? 0.9 : 1;
        const weight = U.round(Math.round((item.startingWeightKg + Math.floor(week / 3) * gain / 8) * deload / exercise.step) * exercise.step, 2);
        const sets = Array.from({ length: item.warmupSets + item.sets }, (_, setIndex) => {
          const warmup = setIndex < item.warmupSets;
          const reps = warmup ? 10 - setIndex * 4 : item.repsMin + (week + index) % 3 - Number(setIndex === item.warmupSets + item.sets - 1);
          const lastSet = setIndex === item.warmupSets + item.sets - 1;
          const hard = !warmup && lastSet && index === 0 && week % 5 === 3;
          const rir = hard ? 0 : lastSet ? 1 : 2;
          const performedAt = start + (3 * 60 + index * 9 * 60 + setIndex * 155) * 1000;
          return {
            id: workoutId + '-' + index + '-' + setIndex,
            type: warmup ? 'warmup' : 'work', done: true, reps,
            weight: warmup ? U.round(Math.round(weight * (0.5 + setIndex * 0.2) / exercise.step) * exercise.step, 2) : weight,
            restSeconds: setIndex ? (warmup ? 65 : exercise.rest) + (elapsed + setIndex) % 17 - 8 : null,
            rpe: warmup ? null : 10 - rir, rir: warmup ? null : rir,
            tags: hard ? ['До отказа'] : [],
            note: !warmup && lastSet && week % 4 === 2 ? 'Следить за темпом' : '',
            createdAt: new Date(performedAt).toISOString()
          };
        });
        return { exerciseId: exercise.id, name: exercise.name, muscles: exercise.muscles, equipment: exercise.equipment, sets };
      });
      data.workouts.push({
        id: workoutId, date, title: day.name, startAt: local.toISOString(), endAt: new Date(start + duration).toISOString(),
        duration, sourceProgram: program.id, sourceProgramDay: day.id, exercises,
        notes: elapsed % 4 === 0 ? workoutNotes[week % workoutNotes.length] : ''
      });
    }

    const metrics = {
      weight: [81.4, -2.8], chest: [99.2, 2.1], waist: [86.4, -5], hips: [98.6, -0.8], shoulders: [113.2, 2.8],
      neck: [37.4, 0.3], bicepsLeft: [32.5, 1.6], bicepsRight: [33.1, 1.4], forearmLeft: [27.2, 0.6],
      forearmRight: [27.7, 0.5], thighLeft: [55.6, 1.2], thighRight: [56.1, 1.3], calfLeft: [36.8, 0.5], calfRight: [37, 0.6]
    };
    for (let date = first, elapsed = 0; date <= today; date = U.addDays(date, 7), elapsed += 7) {
      for (const [type, [start, change]] of Object.entries(metrics)) {
        if (type !== 'weight' && elapsed % 28 !== 0) continue;
        const noise = Math.sin(elapsed / 8) * (type === 'weight' ? 0.45 : 0.18);
        data.measurements.push({ id: 'demo-measure-' + type + '-' + date, type, date, unit: type === 'weight' ? 'кг' : 'см',
          value: U.round(start + change * elapsed / 182 + noise, 1), note: type === 'weight' && elapsed % 28 === 0 ? 'Утром до завтрака' : '',
          createdAt: U.dateAtNoon(date).toISOString() });
      }
    }
    data.goals = {
      bodyWeight: { targetValue: 77.5, startValue: metrics.weight[0], startDate: first, deadline: U.addDays(today, 49), note: 'Держать вес стабильно' },
      lifts: [
        { id: 'demo-goal-bench', exerciseId: 'demo-exercise-bench', exerciseName: 'Жим штанги лёжа', targetValue: 80, targetReps: 6, deadline: U.addDays(today, 56), active: true },
        { id: 'demo-goal-squat', exerciseId: 'demo-exercise-squat', exerciseName: 'Приседания со штангой', targetValue: 95, targetReps: 6, deadline: U.addDays(today, 63), active: true }
      ]
    };
    return data;
  }

  window.TrainingDemo = { create };
})();
