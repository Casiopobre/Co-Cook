package com.enser.cocook.service;

import com.enser.cocook.dto.group.GroupDTO;
import com.enser.cocook.dto.UserDTO;
import com.enser.cocook.dto.group.InviteCodeResponse;
import com.enser.cocook.dto.group.JoinGroupRequest;
import com.enser.cocook.exception.*;
import com.enser.cocook.model.Group;
import com.enser.cocook.model.User;
import com.enser.cocook.repository.GroupRepository;
import com.enser.cocook.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class GroupService {

    private final GroupRepository groupRepository;
    private final UserRepository userRepository;
    private final InviteCodeGenerator inviteCodeGenerator;
    private final GroupAccess groupAccess;

    public List<UserDTO> getMembers(Long groupId, User principal) {
        groupAccess.requireMember(groupId, principal);

        Group group = groupRepository.findById(groupId)
                .orElseThrow(() -> new GroupNotFoundException(groupId));

        return group.getUsers().stream().map(UserDTO::from).toList();
    }

    public InviteCodeResponse getInviteCode(Long groupId, User principal) {
        groupAccess.requireMember(groupId, principal);

        Group group = groupRepository.findById(groupId)
                .orElseThrow(() -> new GroupNotFoundException(groupId));

        return new InviteCodeResponse(group.getInviteCode());
    }

    @Transactional
    public GroupDTO join(Long userId, JoinGroupRequest request, User principal) {
        requireSelf(userId, principal);

        String code = request.inviteCode().trim().toUpperCase();
        Group target = groupRepository.findByInviteCode(code)
                .orElseThrow(InvalidInviteCodeException::new);

        // Se recarga: el principal viene del filtro JWT y no está ligado a esta sesión,
        // y aquí se modifica y se guarda
        User user = userRepository.findById(userId)
                .orElseThrow(InvalidCredentialsException::new);
        Group oldGroup = user.getGroup();

        if (oldGroup.getId().equals(target.getId())) {
            throw new AlreadyInGroupException();
        }

        user.setGroup(target);
        userRepository.save(user);

        // Si el grupo que dejas se queda vacío, se elimina con su planificador,
        // despensa y lista de la compra. Las comidas no se pierden: son de cada
        // usuario, no del grupo
        if (userRepository.countByGroupId(oldGroup.getId()) == 0) {
            groupRepository.delete(oldGroup);
        }

        return new GroupDTO(target.getId(), target.getName());
    }

    private void requireSelf(Long userId, User principal) {
        if (!principal.getId().equals(userId)) {
            throw new NotResourceOwnerException();
        }
    }

    /** Crea y guarda el grupo propio de un usuario. Lo usan el registro, Google y "salir del grupo". */
    public Group createPersonalGroup(String username) {
        String base = username.length() > 90 ? username.substring(0, 90) : username;

        Group group = new Group();
        group.setName(base + "'s group");
        group.setInviteCode(inviteCodeGenerator.generateUnique());
        return groupRepository.save(group);
    }

    @Transactional
    public GroupDTO leave(Long userId, User principal) {
        requireSelf(userId, principal);

        User user = userRepository.findById(userId)
                .orElseThrow(InvalidCredentialsException::new);
        Long oldGroupId = user.getGroup().getId();

        // Si ya estás solo, no hay de qué salir: el grupo ya es solo tuyo
        if (userRepository.countByGroupId(oldGroupId) <= 1) {
            throw new AlreadyAloneException();
        }

        Group personal = createPersonalGroup(user.getUsername());
        user.setGroup(personal);
        userRepository.save(user);

        return new GroupDTO(personal.getId(), personal.getName());
    }
}