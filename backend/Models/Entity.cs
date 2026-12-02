using System.ComponentModel.DataAnnotations;

namespace SkillSwap.Models;

public interface IEntity
{
    int Id { get; set; }

    void Validate();
}