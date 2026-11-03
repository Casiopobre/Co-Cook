package com.enser.cocook.service;

import com.enser.cocook.dto.MealPlanDTO;
import com.enser.cocook.dto.mealplan.CreateMealPlanRequest;
import com.enser.cocook.dto.mealplan.UpdateMealPlanRequest;
import com.enser.cocook.exception.*;
import com.enser.cocook.model.Meal;
import com.enser.cocook.model.MealPlan;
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

@Service
@RequiredArgsConstructor
public class MealPlanService {

    // Con 62 días caben dos meses completos: de sobra para un calendario semanal o mensual
    private static final long MAX_RANGE_DAYS = 62;

    private final MealPlanRepository mealPlanRepository;
    private final MealRepository mealRepository;
    private final GroupRepository groupRepository;
    private final MealAccessService access;

    public List<MealPlanDTO> list(Long groupId, LocalDate from, LocalDate to, User principal) {
        requireMember(groupId, principal);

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
        requireMember(groupId, principal);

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
        requireMember(groupId, principal);

        // Si la entrada es de otro grupo, no se distingue de una que no existe
        MealPlan plan = mealPlanRepository.findByIdAndGroupId(id, groupId)
                .orElseThrow(MealPlanNotFoundException::new);
        mealPlanRepository.delete(plan);
    }

    @Transactional
    public MealPlanDTO updateQuantity(Long groupId, Long id, UpdateMealPlanRequest request, User principal) {
        requireMember(groupId, principal);

        // Si la entrada es de otro grupo, no se distingue de una que no existe
        MealPlan plan = mealPlanRepository.findByIdAndGroupId(id, groupId)
                .orElseThrow(MealPlanNotFoundException::new);

        plan.setQuantityGrams(request.quantityGrams());
        return MealPlanDTO.from(plan);
    }

    // El grupo del principal viene cargado con el usuario (@EntityGraph en findByEmail)
    private void requireMember(Long groupId, User principal) {
        if (!principal.getGroup().getId().equals(groupId)) {
            throw new NotGroupMemberException();
        }
    }
}