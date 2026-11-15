package com.enser.cocook.service;

import com.enser.cocook.dto.MealPlanDTO;
import com.enser.cocook.dto.mealplan.CreateMealPlanRequest;
import com.enser.cocook.dto.mealplan.UpdateMealPlanRequest;
import com.enser.cocook.exception.*;
import com.enser.cocook.model.Meal;
import com.enser.cocook.model.MealPlan;
import com.enser.cocook.model.MealPlanConsumption;
import com.enser.cocook.model.User;
import com.enser.cocook.repository.GroupRepository;
import com.enser.cocook.repository.MealPlanRepository;
import com.enser.cocook.repository.MealRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class MealPlanService {

    // Con 62 días caben dos meses completos: de sobra para un calendario semanal o mensual
    private static final long MAX_RANGE_DAYS = 62;

    private final MealPlanRepository mealPlanRepository;
    private final MealRepository mealRepository;
    private final GroupRepository groupRepository;
    private final MealAccessService access;
    private final GroupAccess groupAccess;
    private final PantryService pantryService;

    public List<MealPlanDTO> list(Long groupId, LocalDate from, LocalDate to, User principal) {
        groupAccess.requireMember(groupId, principal);

        if (to.isBefore(from)) {
            throw new InvalidDateRangeException("La fecha final no puede ser anterior a la inicial");
        }
        if (ChronoUnit.DAYS.between(from, to) > MAX_RANGE_DAYS) {
            throw new InvalidDateRangeException("El rango máximo es de " + MAX_RANGE_DAYS + " días");
        }

        return mealPlanRepository.findByGroupAndRange(groupId, from, to)
                .stream().map(MealPlanDTO::from).toList();
    }

    public MealPlanDTO create(Long groupId, CreateMealPlanRequest request, User principal) {
        groupAccess.requireMember(groupId, principal);

        Meal meal = mealRepository.findById(request.mealId()).orElseThrow(MealNotFoundException::new);
        // Si no es del catálogo ni la tienes guardada, para ti no existe
        if (!access.canPlan(principal, meal)) throw new MealNotFoundException();

        if (mealPlanRepository.existsByGroupIdAndMealTypeAndDate(
                groupId, request.mealType(), request.date())) {
            throw new MealSlotTakenException();
        }

        MealPlan plan = new MealPlan();
        plan.setGroup(groupRepository.getReferenceById(groupId));
        plan.setMeal(meal);
        plan.setMealType(request.mealType());
        plan.setDate(request.date());
        plan.setQuantityGrams(request.quantityGrams());

        try {
            return MealPlanDTO.from(mealPlanRepository.save(plan));
        } catch (DataIntegrityViolationException e) {
            // Otra persona del grupo ocupó la franja entre la comprobación y el guardado
            throw new MealSlotTakenException();
        }
    }

    public void delete(Long groupId, Long id, User principal) {
        groupAccess.requireMember(groupId, principal);

        // Si la entrada es de otro grupo, no se distingue de una que no existe
        MealPlan plan = mealPlanRepository.findByIdAndGroupId(id, groupId)
                .orElseThrow(MealPlanNotFoundException::new);
        mealPlanRepository.delete(plan);
    }

    @Transactional
    public MealPlanDTO update(Long groupId, Long id, UpdateMealPlanRequest request, User principal) {
        groupAccess.requireMember(groupId, principal);

        if (request.quantityGrams() == null && request.cooked() == null) {
            throw new InvalidMealPlanException("Indica qué quieres cambiar");
        }

        // Si la entrada es de otro grupo, no se distingue de una que no existe
        MealPlan plan = mealPlanRepository.findByIdAndGroupId(id, groupId)
                .orElseThrow(MealPlanNotFoundException::new);

        // 1) Desmarcar: se devuelve a la despensa lo que se descontó
        if (Boolean.FALSE.equals(request.cooked())) {
            // Idempotente: solo quien consigue el cambio devuelve lo gastado
            if (mealPlanRepository.markUncooked(plan.getId()) == 1) {
                pantryService.restore(groupId, plan.getConsumptions());
                plan.getConsumptions().clear();
            }
            plan.setCooked(false); // en cualquier caso, ya no está cocinada
        }

        // 2) Cantidad: no se puede cambiar mientras esté cocinada
        if (request.quantityGrams() != null) {
            if (plan.isCooked()) throw new MealPlanCookedException();
            plan.setQuantityGrams(request.quantityGrams());
        }

        // 3) Cocinar: se descuenta de la despensa y se apunta lo descontado
        if (Boolean.TRUE.equals(request.cooked())) {
            if (mealPlanRepository.markCooked(plan.getId()) == 1) {
                Map<Long, Integer> consumed =
                        pantryService.consume(groupId, plan.getMeal(), plan.getQuantityGrams());

                consumed.forEach((mealId, grams) -> {
                    MealPlanConsumption record = new MealPlanConsumption();
                    record.setMealPlan(plan);
                    record.setMeal(mealRepository.getReferenceById(mealId));
                    record.setQuantityGrams(grams);
                    plan.getConsumptions().add(record);
                });
            }
            plan.setCooked(true);
        }

        return MealPlanDTO.from(plan);
    }
}