package com.enser.cocook.service;

import com.enser.cocook.exception.NotGroupMemberException;
import com.enser.cocook.model.User;
import org.springframework.stereotype.Component;

@Component
public class GroupAccess {

    // El grupo del principal viene cargado con el usuario (@EntityGraph en findByEmail)
    public void requireMember(Long groupId, User principal) {
        if (!principal.getGroup().getId().equals(groupId)) {
            throw new NotGroupMemberException();
        }
    }
}