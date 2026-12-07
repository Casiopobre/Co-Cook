package com.enser.cocook.service;

import com.enser.cocook.dto.meal.MealDTO;
import com.enser.cocook.dto.meal.MealDetailDTO;
import com.enser.cocook.dto.meal.CreateMealRequest;
import com.enser.cocook.dto.meal.IngredientRequest;
import com.enser.cocook.exception.*;
import com.enser.cocook.model.Meal;
import com.enser.cocook.model.MealIngredient;
import com.enser.cocook.model.SavedMeal;
import com.enser.cocook.model.User;
import com.enser.cocook.repository.MealRepository;
import com.enser.cocook.repository.SavedMealRepository;
import com.enser.cocook.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class MealService {

    private final MealRepository mealRepository;
    private final SavedMealRepository savedMealRepository;
    private final UserRepository userRepository;
    private final MealAccessService access;

    // ---- Catálogo importado de Open Food Facts ----

    public List<MealDTO> searchCatalog(String q, int limit) {
        String query = q == null ? "" : q.trim();
        if (query.length() < 3) throw new InvalidSearchException("Escribe al menos 3 caracteres");
        if (query.length() > 100) throw new InvalidSearchException("La búsqueda es demasiado larga");

        List<String> words = Arrays.stream(query.toLowerCase(Locale.ROOT).split("\\s+"))
                .filter(w -> !w.isBlank())
                .limit(3)
                .map(MealService::escapeLike)
                .toList();

        String w1 = words.get(0);
        String w2 = words.size() > 1 ? words.get(1) : "";
        String w3 = words.size() > 2 ? words.get(2) : "";

        return mealRepository
                .searchCatalog(w1, w2, w3, PageRequest.of(0, Math.clamp(limit, 1, 30)))
                .stream().map(MealDTO::from).toList();
    }

    private static String escapeLike(String s) {
        return s.replace("!", "!!").replace("%", "!%").replace("_", "!_");
    }

    // ---- Lectura ----

    public MealDetailDTO findDetail(Long id, User principal) {
        Meal meal = mealRepository.findById(id).orElseThrow(MealNotFoundException::new);
        if (!access.canSee(principal, meal)) throw new MealNotFoundException();
        return MealDetailDTO.from(meal, !isAuthor(meal, principal.getId()));
    }

    // ---- Creación: la comida queda en tu colección ----

    @Transactional
    public MealDTO create(CreateMealRequest request, User principal) {
        Long userId = principal.getId();
        String name = request.name().trim();

        if (savedMealRepository.existsByUserIdAndMealNameIgnoreCase(userId, name)) {
            throw new MealNameAlreadyExistsException(name);
        }

        Meal meal = new Meal();
        meal.setName(name);
        meal.setCreatedBy(userRepository.getReferenceById(userId));

        boolean composite = request.ingredients() != null && !request.ingredients().isEmpty();
        if (composite) {
            fillFromIngredients(meal, request.ingredients(), userId, null);
        } else {
            fillFromValues(meal, request);
        }

        Meal saved = mealRepository.save(meal);
        savedMealRepository.save(new SavedMeal(userRepository.getReferenceById(userId), saved));
        return MealDTO.from(saved);
    }

    // ---- Edición: el autor modifica; el resto edita su propia copia ----

    @Transactional
    public MealDTO update(Long id, CreateMealRequest request, User principal) {
        Long userId = principal.getId();
        Meal original = mealRepository.findById(id).orElseThrow(MealNotFoundException::new);

        boolean author = isAuthor(original, userId);
        // Para editar hay que ser su autor o tenerla en tu colección; si no, para ti no existe
        if (!author && !savedMealRepository.existsByUserIdAndMealId(userId, id)) {
            throw new MealNotFoundException();
        }

        String name = request.name().trim();
        if (savedMealRepository.existsByUserIdAndMealNameIgnoreCaseAndMealIdNot(userId, name, id)) {
            throw new MealNameAlreadyExistsException(name);
        }

        Meal target = author ? original : new Meal();
        target.setName(name);
        if (!author) target.setCreatedBy(userRepository.getReferenceById(userId));

        boolean composite = request.ingredients() != null && !request.ingredients().isEmpty();
        if (composite) {
            fillFromIngredients(target, request.ingredients(), userId, original);
        } else {
            fillFromValues(target, request);
            target.getIngredients().clear(); // pasa a ser una comida simple
        }

        Meal result = mealRepository.save(target);

        if (!author) {
            // La copia sustituye a la original en mi colección; la original sigue intacta
            savedMealRepository.deleteByUserIdAndMealId(userId, id);
            savedMealRepository.save(new SavedMeal(userRepository.getReferenceById(userId), result));
        }
        return MealDTO.from(result);
    }

    @Transactional
    public void delete(Long id, User principal) {
        Long userId = principal.getId();
        Meal meal = mealRepository.findById(id).orElseThrow(MealNotFoundException::new);

        // Si no la ves, para ti no existe (404); si la ves pero no es tuya, 403
        if (!access.canSee(principal, meal)) throw new MealNotFoundException();
        if (!isAuthor(meal, userId)) throw new NotMealAuthorException();

        // Sale de tu colección y pierdes la autoría: ya nadie podrá modificarla en el sitio
        savedMealRepository.deleteByUserIdAndMealId(userId, id);
        meal.setCreatedBy(null);

        deleteIfOrphan(meal);
    }

    /** Borra la comida si ya nadie la usa. Nunca las del catálogo ni las que aún tienen autor. */
    @Transactional
    public void deleteIfOrphan(Meal meal) {
        if (meal.isFromCatalog() || meal.getCreatedBy() != null) return;

        mealRepository.flush(); // que la baja y el cambio de autoría ya estén en la base de datos
        if (!mealRepository.isReferenced(meal.getId())) {
            mealRepository.delete(meal); // sus ingredientes se borran en cascada
        }
    }

    // ---- Cálculo de valores ----

    private void fillFromValues(Meal meal, CreateMealRequest r) {
        if (r.kcalPer100g() == null || r.carbsPer100g() == null
                || r.proteinsPer100g() == null || r.fatsPer100g() == null) {
            throw new InvalidMealException("Indica los valores por 100 g, o añade ingredientes");
        }
        meal.setKcalPer100g(r.kcalPer100g());
        meal.setCarbsPer100g(r.carbsPer100g());
        meal.setProteinsPer100g(r.proteinsPer100g());
        meal.setFatsPer100g(r.fatsPer100g());
    }

    /** original: la comida que se está editando (null al crear); sus ingredientes actuales se conservan. */
    private void fillFromIngredients(Meal meal, List<IngredientRequest> items, Long userId, Meal original) {
        List<Long> ids = items.stream().map(IngredientRequest::ingredientId).toList();
        if (new HashSet<>(ids).size() != ids.size()) {
            throw new InvalidMealException("Un ingrediente no puede aparecer dos veces");
        }

        Set<Long> mine = new HashSet<>(savedMealRepository.findSavedMealIds(userId, ids));
        // Los ingredientes que ya tenía la comida se conservan aunque no estén en tu colección
        Set<Long> carried = original == null ? Set.of()
                : original.getIngredients().stream()
                .map(i -> i.getIngredient().getId())
                .collect(Collectors.toSet());
        Map<Long, Meal> found = mealRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(Meal::getId, Function.identity()));

        List<MealIngredient> rows = new ArrayList<>();
        double kcal = 0, carbs = 0, proteins = 0, fats = 0;
        int totalGrams = 0;

        for (IngredientRequest item : items) {
            Meal ingredient = found.get(item.ingredientId());
            boolean usable = ingredient != null
                    && (ingredient.isFromCatalog()
                    || mine.contains(ingredient.getId())
                    || carried.contains(ingredient.getId()));
            if (!usable) {
                throw new InvalidMealException("Ingrediente no encontrado: " + item.ingredientId());
            }

            // Al editar en el sitio, una comida no puede acabar dentro de sí misma, ni indirectamente
            if (meal.getId() != null && dependsOn(ingredient, meal.getId())) {
                throw new InvalidMealException("Una comida no puede contenerse a sí misma");
            }

            double factor = item.quantityGrams() / 100.0;
            kcal += ingredient.getKcalPer100g() * factor;
            carbs += ingredient.getCarbsPer100g() * factor;
            proteins += ingredient.getProteinsPer100g() * factor;
            fats += ingredient.getFatsPer100g() * factor;
            totalGrams += item.quantityGrams();

            MealIngredient row = new MealIngredient();
            row.setMeal(meal);
            row.setIngredient(ingredient);
            row.setQuantityGrams(item.quantityGrams());
            rows.add(row);
        }

        // Lo acumulado es el total de la receta; se guarda "por 100 g del plato", redondeando una vez
        double per100 = 100.0 / totalGrams;
        meal.setKcalPer100g(round1(kcal * per100));
        meal.setCarbsPer100g(round1(carbs * per100));
        meal.setProteinsPer100g(round1(proteins * per100));
        meal.setFatsPer100g(round1(fats * per100));

        // Ya validado todo: se sustituyen los ingredientes. El flush hace que los borrados se ejecuten
        // antes que los inserts; si no, la restricción única (comida, ingrediente) falla al repetir uno
        if (meal.getId() != null) {
            meal.getIngredients().clear();
            mealRepository.flush();
        }
        meal.getIngredients().addAll(rows);
    }

    // ¿Aparece "targetId" dentro de la receta de "root", a cualquier profundidad?
    private boolean dependsOn(Meal root, Long targetId) {
        Deque<Meal> stack = new ArrayDeque<>();
        Set<Long> seen = new HashSet<>();
        stack.push(root);
        while (!stack.isEmpty()) {
            Meal m = stack.pop();
            if (m.getId().equals(targetId)) return true;
            if (!seen.add(m.getId())) continue;
            m.getIngredients().forEach(i -> stack.push(i.getIngredient()));
        }
        return false;
    }

    private boolean isAuthor(Meal meal, Long userId) {
        return meal.getCreatedBy() != null && meal.getCreatedBy().getId().equals(userId);
    }

    private static double round1(double v) {
        return Math.round(v * 10) / 10.0;
    }
}